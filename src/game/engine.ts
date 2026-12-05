import { cards, labs, materials, methods, tiles } from './content.ts'
import type { Card, Discount, Material, Method } from './content.ts'

export type Sample = {
  key: string
  material: Material
  milled: boolean
  observations: Partial<Record<Method, number>>
  paper: boolean
  patent: boolean
}
export type Cell = { parts: [string, string, string]; ratings?: number[] }
export type Lab = {
  funds: number
  ap: number
  reputation: number
  position: number
  hand: Card[]
  deck: Card[]
  discard: Card[]
  samples: Sample[]
  cells: Cell[]
  equipment: Method[]
  discountUsed: boolean
}
export const strategies = ['papers', 'battery', 'patents'] as const
export type Strategy = (typeof strategies)[number]
export type Seats = readonly [Strategy, Strategy, Strategy, Strategy]
const campaignSeats: Seats = ['papers', 'papers', 'battery', 'patents']

export type RulesVersion = 1 | 2
export type Game = {
  rulesVersion: RulesVersion
  seed: number
  rng: number
  year: number
  years: 10 | 20
  phase: 'roll' | 'research' | 'finished'
  die: number | null
  labs: Lab[]
  log: { year: number; lab: number; text: string }[]
}
export type Action =
  | { type: 'synthesis'; material: Material; slot?: number }
  | { type: 'mill'; sample: string; slot: number }
  | { type: 'measure'; sample: string; method: Method; slot?: number }
  | { type: 'grant'; slot: number }
  | { type: 'paper' | 'patent'; sample: string }
  | { type: 'buy' }
  | { type: 'build'; parts: [string, string, string] }
  | { type: 'test'; cell: number }
export type Command = Action | { type: 'roll' } | { type: 'end' }
export type Quote = {
  title: string
  fee: number
  ap: number
  reason: string
  rental: number
  usesDiscount: boolean
}

function hash(seed: number, key: string) {
  let n = seed ^ 2166136261
  for (const ch of key) n = Math.imul(n ^ ch.charCodeAt(0), 16777619)
  n = Math.imul(n ^ (n >>> 16), 0x85ebca6b)
  return (n ^ (n >>> 13)) >>> 0
}
function next(g: Game) {
  g.rng = (Math.imul(g.rng, 1664525) + 1013904223) >>> 0
  return g.rng / 4294967296
}
function shuffle(g: Game, deck: Card[]) {
  for (let i = deck.length - 1; i > 0; i--) {
    const j = Math.floor(next(g) * (i + 1))
    ;[deck[i], deck[j]] = [deck[j], deck[i]]
  }
  return deck
}
function log(g: Game, id: number, text: string) {
  g.log.push({ year: g.year, lab: id, text })
}
export function newGame(seed: number, years: 10 | 20 = 20, rulesVersion: RulesVersion = 2): Game {
  const g: Game = {
    rulesVersion,
    seed,
    rng: seed,
    years,
    year: 1,
    phase: 'roll',
    die: null,
    labs: [],
    log: [],
  }
  for (const _ of labs)
    g.labs.push({
      funds: 18,
      ap: 3,
      reputation: 0,
      position: 0,
      samples: [],
      cells: [],
      equipment: [],
      discountUsed: false,
      hand: ['alloy', 'sulfide', 'mill', 'xrd', 'grant'],
      deck: shuffle(g, ['lfp', 'mill', 'eis', 'xps', 'grant']),
      discard: [],
    })
  log(g, 0, '研究を開始。基礎予算を含む 18 F と初期手札を獲得。')
  return g
}
export function sampleName(s: Sample) {
  return cards[s.material].name + (s.milled ? '（粉砕）' : '')
}
export function evidence(s: Sample) {
  return Object.keys(s.observations).length
}
function findSample(lab: Lab, key: string) {
  return lab.samples.find((s) => s.key === key)
}
function makeSample(material: Material, milled = false): Sample {
  return {
    key: material + (milled ? '-mill' : ''),
    material,
    milled,
    observations: {},
    paper: false,
    patent: false,
  }
}
function property(g: Game, key: string, method: Method) {
  return 45 + (hash(g.seed, key + ':' + method) % 51)
}
export function cellIndex(ratings: number[]) {
  return Math.round(ratings[0] * 0.3 + ratings[1] * 0.2 + ratings[2] * 0.25 + ratings[3] * 0.25)
}
export const ratingNames = ['エネルギー', '出力', '寿命', '界面安定性']
function evaluateCell(g: Game, parts: string[]) {
  const average = (method: Method) =>
    parts.reduce((sum, key) => sum + property(g, key, method), 0) / 3
  const contact = (hash(g.seed, parts.join('/')) % 17) - 8
  return [
    average('xrd') + contact,
    average('eis') - contact,
    (average('xrd') + average('xps')) / 2,
    average('xps') + contact,
  ].map((v) => Math.min(100, Math.max(0, Math.round(v))))
}
export function equipmentOwner(g: Game, method: Method) {
  return g.labs.findIndex((l) => l.equipment.includes(method))
}
export function cardAction(card: Card, slot: number, sample = ''): Action {
  if (card === 'grant') return { type: 'grant', slot }
  if (card === 'mill') return { type: 'mill', sample, slot }
  if (methods.includes(card as Method))
    return { type: 'measure', sample, method: card as Method, slot }
  return { type: 'synthesis', material: card as Material, slot }
}

export function quote(g: Game, id: number, a: Action): Quote {
  const lab = g.labs[id],
    tile = tiles[lab.position]
  const s = 'sample' in a ? findSample(lab, a.sample) : undefined
  let title: string,
    fee = 0,
    ap = 1,
    reason = '',
    rental = 0,
    expected: Card | undefined,
    discount: Discount | undefined
  switch (a.type) {
    case 'synthesis':
      title = cards[a.material].name + 'を合成'
      fee = a.slot === undefined ? 3 : 2
      expected = a.material
      discount = 'synthesis'
      if (findSample(lab, a.material)) reason = 'この試料は合成済みです。'
      break
    case 'mill':
      title = '試料をミリング'
      expected = 'mill'
      fee = 2
      discount = 'synthesis'
      if (!s || s.milled || findSample(lab, s.material + '-mill'))
        reason = '未加工の試料を選んでください。'
      break
    case 'measure': {
      title = a.method.toUpperCase() + 'で測定'
      expected = a.method
      discount = 'measure'
      const owner = equipmentOwner(g, a.method)
      rental = owner >= 0 && owner !== id ? 1 : 0
      fee = owner === id || a.slot !== undefined ? 0 : 1
      if (!s) reason = '先に材料を合成してください。'
      else if (s.observations[a.method] !== undefined) reason = 'この測定は完了しています。'
      break
    }
    case 'grant':
      title = '研究費を獲得'
      expected = 'grant'
      break
    case 'paper':
    case 'patent': {
      const patent = a.type === 'patent'
      title = patent ? '特許を出願' : '論文を発表'
      fee = patent ? 3 : 1
      discount = a.type
      if (!s || evidence(s) < 2) reason = '異なる測定を2種類完了してください。'
      else if (
        patent &&
        g.labs.some((l) =>
          l.samples.some((other) => other.key === s.key && (other.paper || other.patent)),
        )
      )
        reason = 'この材料はすでに公開・出願されています。'
      else if (!patent && s.paper) reason = 'この論文は発表済みです。'
      break
    }
    case 'buy':
      title = (tile.method?.toUpperCase() ?? '設備') + 'を購入'
      fee = tile.price ?? 0
      if (!tile.method || equipmentOwner(g, tile.method) !== -1)
        reason = '購入可能な測定装置のマスに止まってください。'
      break
    case 'build':
      title = '電池セルを試作'
      ap = 2
      fee = 3
      discount = 'build'
      if (!materials.every((m, i) => findSample(lab, a.parts[i])?.material === m))
        reason = '負極・電解質・正極の試料が必要です。'
      else if (lab.cells.some((c) => c.parts.join('/') === a.parts.join('/')))
        reason = 'この構成は試作済みです。'
      break
    case 'test':
      title = '充放電を評価'
      ap = 2
      fee = 2
      if (!lab.cells[a.cell] || lab.cells[a.cell].ratings) reason = '未評価のセルを選んでください。'
      break
  }
  const usesDiscount =
    !lab.discountUsed && discount !== undefined && discount === tile.discount && fee > 0
  fee = Math.max(0, fee - Number(usesDiscount)) + rental
  if (
    'slot' in a &&
    a.slot !== undefined &&
    (!Number.isInteger(a.slot) || lab.hand[a.slot] !== expected)
  )
    reason = 'そのカードは手札にありません。'
  if (lab.funds < fee) reason = '研究費が足りません。'
  if (lab.ap < ap) reason = 'この年度の AP が足りません。'
  if (g.phase !== 'research')
    reason = g.phase === 'finished' ? '研究期間が終了しました。' : 'ダイスを振ると研究できます。'
  return { title, ap, fee, reason, rental, usesDiscount }
}

// Mutators are private. Human and CPU decisions pass through the same price and legality check.
function research(g: Game, id: number, action: Action): boolean {
  const q = quote(g, id, action)
  if (q.reason) return false
  const lab = g.labs[id]
  const sample = 'sample' in action ? findSample(lab, action.sample)! : undefined
  let result = q.title
  lab.funds -= q.fee
  lab.ap -= q.ap
  lab.discountUsed ||= q.usesDiscount
  if ('slot' in action && action.slot !== undefined)
    lab.discard.push(...lab.hand.splice(action.slot, 1))
  switch (action.type) {
    case 'synthesis':
      lab.samples.push(makeSample(action.material))
      break
    case 'mill':
      lab.samples.push(makeSample(sample!.material, true))
      result = sampleName(sample!) + 'から粉砕試料を作製'
      break
    case 'measure':
      sample!.observations[action.method] = property(g, sample!.key, action.method)
      if (q.rental) g.labs[equipmentOwner(g, action.method)].funds += q.rental
      result =
        sampleName(sample!) + 'を' + q.title + '（' + sample!.observations[action.method] + '）'
      break
    case 'grant':
      lab.funds += 4
      result = '助成金 +4 F を獲得'
      break
    case 'paper':
      sample!.paper = true
      lab.reputation += 4
      result = sampleName(sample!) + 'の論文を発表（名声 +4）'
      break
    case 'patent':
      sample!.patent = true
      lab.reputation += 2
      result = sampleName(sample!) + 'の特許を取得（名声 +2）'
      break
    case 'buy':
      lab.equipment.push(tiles[lab.position].method!)
      break
    case 'build':
      lab.cells.push({ parts: [...action.parts] })
      break
    case 'test': {
      const cell = lab.cells[action.cell]
      cell.ratings = evaluateCell(g, cell.parts)
      result = 'セル ' + (action.cell + 1) + ' を評価（総合 ' + cellIndex(cell.ratings) + '）'
      break
    }
  }
  log(g, id, result)
  return true
}
function roll(g: Game, id: number) {
  const lab = g.labs[id],
    die = 1 + Math.floor(next(g) * 6)
  const dest = lab.position + die
  lab.position = dest % tiles.length
  const tile = tiles[lab.position]
  lab.funds += (dest >= tiles.length ? 2 : 0) + (tile.cash ?? 0)
  log(
    g,
    id,
    die +
      ' マス移動して「' +
      tile.name +
      '」に到着。' +
      (dest >= tiles.length ? '周回 +2 F。' : '') +
      tile.effect,
  )
  return die
}

type ResearchOptions = { cellWork: Action[]; labWork: Action[]; hand: Action[]; supply: Action[] }

function measuredMean(sample: Sample) {
  const values = Object.values(sample.observations)
  return values.reduce((sum, value) => sum + value, 0) / values.length
}

// Only the lab's own measurements and completed cell tests inform these follow-ups.
function comparisonExperiments(lab: Lab, strategy: Strategy): Action[] {
  if (strategy === 'patents') return []
  const tested = lab.cells.filter((cell) => cell.ratings)
  if (!tested.length) return []
  const control = tested.toSorted((a, b) => cellIndex(b.ratings!) - cellIndex(a.ratings!))[0]
  const measured = materials.map(
    (material) =>
      lab.samples
        .filter((sample) => sample.material === material && evidence(sample) > 0)
        .toSorted((a, b) => measuredMean(b) - measuredMean(a))[0],
  )
  const experiments: Action[] = []
  if (
    measured.every(Boolean) &&
    measured.reduce((sum, sample) => sum + measuredMean(sample), 0) / materials.length >
      cellIndex(control.ratings!)
  ) {
    experiments.push({
      type: 'build',
      parts: measured.map((sample) => sample.key) as Cell['parts'],
    })
  }
  // The battery lab investigates one changed component at a time, up to four evaluated designs.
  if (strategy === 'battery' && tested.length < 4) {
    for (const [index, material] of materials.entries()) {
      const alternative = lab.samples.find(
        (sample) =>
          sample.material === material &&
          sample.key !== control.parts[index] &&
          evidence(sample) > 0,
      )
      if (!alternative) continue
      const parts: Cell['parts'] = [...control.parts]
      parts[index] = alternative.key
      experiments.push({ type: 'build', parts })
    }
  }
  return experiments
}

function balancedPriorities(
  game: Game,
  id: number,
  strategy: Strategy,
  options: ResearchOptions,
): Action[] {
  const lab = game.labs[id]
  const publicRecipes = new Set(
    game.labs.flatMap((other) =>
      other.samples.filter((s) => s.paper || s.patent).map((s) => s.key),
    ),
  )
  const patents: Action[] = lab.samples.map((sample) => ({ type: 'patent', sample: sample.key }))
  const papers: Action[] = lab.samples.map((sample) => ({ type: 'paper', sample: sample.key }))
  // The seed breaks ties between research topics independently of hidden material properties.
  const topics = [...options.hand, ...options.supply]
    .filter((action) => action.type === 'synthesis' || action.type === 'mill')
    .map((action) => {
      const key = action.type === 'mill' ? action.sample + '-mill' : action.material
      return {
        action,
        public: publicRecipes.has(key),
        priority: hash(game.seed, 'topic:' + id + ':' + key),
      }
    })
    .sort((a, b) => Number(a.public) - Number(b.public) || a.priority - b.priority)
  const synthesis = topics.map((topic) => topic.action)
  const prototypes = [...options.cellWork, ...comparisonExperiments(lab, strategy)]
  const firstPrototype = lab.cells.some((cell) => cell.ratings) ? [] : prototypes
  const extraEvidence: Action[] = lab.samples
    .filter(
      (sample) =>
        evidence(sample) === 2 && Object.values(sample.observations).every((value) => value < 70),
    )
    .map((sample) => ({
      type: 'measure',
      method: methods.find((method) => sample.observations[method] === undefined)!,
      sample: sample.key,
    }))
  const opportunities: Action[] = [
    { type: 'buy' },
    ...options.hand.filter((action) => action.type === 'grant'),
  ]
  const research = [
    ...options.labWork,
    ...firstPrototype,
    ...synthesis,
    ...extraEvidence,
    ...prototypes,
    ...opportunities,
  ]
  if (strategy === 'patents') {
    const unclaimedStudies = options.labWork.filter(
      (action) => action.type === 'measure' && !publicRecipes.has(action.sample),
    )
    const newTopics = topics.filter((topic) => !topic.public).map((topic) => topic.action)
    return [...patents, ...unclaimedStudies, ...newTopics, ...papers, ...research]
  }
  if (strategy === 'battery') {
    const hasTwoFindings = lab.samples.filter((sample) => sample.paper || sample.patent).length >= 2
    if (hasTwoFindings && firstPrototype.length) {
      return [
        ...firstPrototype,
        ...synthesis.filter((action) => action.type === 'synthesis'),
        ...patents,
        ...papers,
        ...research,
      ]
    }
    return [
      ...patents,
      ...papers,
      ...options.labWork,
      ...prototypes,
      ...synthesis,
      ...extraEvidence,
      ...opportunities,
    ]
  }
  return [...patents, ...papers, ...research]
}
export function cpuAction(g: Game, id: number, strategy: Strategy): Action | undefined {
  const lab = g.labs[id]
  const cellWork: Action[] = lab.cells.map((_, cell) => ({ type: 'test', cell }))
  const parts = materials.map(
    (m) => lab.samples.find((s) => s.material === m && s.milled)?.key ?? m,
  ) as Cell['parts']
  cellWork.push({ type: 'build', parts })
  const labWork: Action[] = []
  for (const s of lab.samples.toSorted((a, b) => evidence(b) - evidence(a))) {
    if (evidence(s) >= 2) continue
    for (const method of methods) {
      const slot = lab.hand.indexOf(method)
      labWork.push({ type: 'measure', sample: s.key, method, slot: slot >= 0 ? slot : undefined })
    }
  }
  const hand = lab.hand.flatMap((c, slot) =>
    c === 'mill' ? lab.samples.map((s) => cardAction(c, slot, s.key)) : [cardAction(c, slot)],
  )
  const supply: Action[] = materials.map((material) => ({ type: 'synthesis', material }))
  if (g.rulesVersion === 2) {
    const proposals = balancedPriorities(g, id, strategy, { cellWork, labWork, hand, supply })
    return proposals.find((action) => !quote(g, id, action).reason)
  }
  const publishing: Action[] = lab.samples.flatMap((s) =>
    (strategy === 'patents' ? (['patent', 'paper'] as const) : (['paper', 'patent'] as const)).map(
      (type) => ({
        type,
        sample: s.key,
      }),
    ),
  )
  const priorities =
    strategy === 'battery'
      ? [
          ...cellWork,
          ...hand.filter((a) => a.type === 'synthesis'),
          ...supply,
          ...publishing,
          ...labWork,
        ]
      : [...publishing, ...labWork, ...cellWork]
  const actions: Action[] = [...priorities, { type: 'buy' }, ...hand, ...supply]
  return actions.find((a) => !quote(g, id, a).reason)
}
function cpuResearch(g: Game, id: number, strategy: Strategy) {
  while (g.labs[id].ap > 0) {
    const choice = cpuAction(g, id, strategy)
    if (!choice) break
    research(g, id, choice)
  }
}
function yearLeader(g: Game) {
  if (g.rulesVersion === 1 || g.year === 1) return 0
  return ((hash(g.seed, 'initiative') % g.labs.length) + g.year - 2) % g.labs.length
}
function takeCpuTurn(g: Game, id: number, seats: Seats) {
  roll(g, id)
  cpuResearch(g, id, seats[id])
}
function closeYear(g: Game, seats: Seats = campaignSeats) {
  // Turns before the human were already taken when this year began.
  const stop = yearLeader(g) || g.labs.length
  for (let id = 1; id < stop; id++) takeCpuTurn(g, id, seats)
  if (g.year === g.years) {
    g.phase = 'finished'
    log(g, 0, '全年度の研究を完了。最終得点を集計。')
    return
  }
  g.year++
  g.phase = 'roll'
  g.die = null
  for (const lab of g.labs) {
    lab.ap = 3
    lab.discountUsed = false
    lab.funds +=
      6 +
      Math.min(3, Math.floor(lab.reputation / 5)) +
      lab.samples.filter((s) => s.patent).length -
      lab.equipment.length
    lab.discard.push(...lab.hand)
    lab.hand = []
    while (lab.hand.length < 5) {
      if (!lab.deck.length) {
        lab.deck = shuffle(g, lab.discard)
        lab.discard = []
      }
      lab.hand.push(lab.deck.pop()!)
    }
  }
  log(g, 0, '年度予算を精算。AP を回復し、手札を5枚補充。')
  const leader = yearLeader(g)
  if (leader !== 0) {
    g.phase = 'research'
    for (let id = leader; id < g.labs.length; id++) takeCpuTurn(g, id, seats)
    g.phase = 'roll'
  }
}
/** Simulate the human seat with the same actions, opponents and year settlement as the browser. */
export function simulateCareer(
  seed: number,
  years: 10 | 20,
  seats: Seats,
  rulesVersion: RulesVersion = 2,
): Game {
  const g = newGame(seed, years, rulesVersion)
  while (g.phase !== 'finished') {
    g.die = roll(g, 0)
    g.phase = 'research'
    cpuResearch(g, 0, seats[0])
    closeYear(g, seats)
  }
  return g
}
export function step(g: Game, command: Command): Game {
  if (command.type === 'roll' ? g.phase !== 'roll' : g.phase !== 'research') return g
  const nextGame = structuredClone(g)
  if (command.type === 'roll') {
    nextGame.die = roll(nextGame, 0)
    nextGame.phase = 'research'
  } else if (command.type === 'end') closeYear(nextGame)
  else if (!research(nextGame, 0, command)) return g
  return nextGame
}
export function score(lab: Lab, rulesVersion: RulesVersion = 2) {
  const discovery = Math.min(
    25,
    5 *
      lab.samples.filter(
        (s) => evidence(s) >= 2 && Object.values(s.observations).some((v) => v >= 70),
      ).length,
  )
  const tested = lab.cells.flatMap((cell) => (cell.ratings ? [cellIndex(cell.ratings)] : []))
  const best = Math.max(0, ...tested)
  const battery =
    rulesVersion === 1
      ? Math.round(best / 4)
      : Math.round((best * 21) / 100) + (tested.length >= 2 ? 4 : 0)
  const papers = Math.min(20, 4 * lab.samples.filter((s) => s.paper).length)
  const patents = Math.min(20, 4 * lab.samples.filter((s) => s.patent).length)
  const assets = Math.min(
    10,
    Math.floor(
      (lab.funds +
        lab.equipment.reduce(
          (sum, m) => sum + Math.floor(tiles.find((t) => t.method === m)!.price! / 2),
          0,
        )) /
        5,
    ),
  )
  return {
    discovery,
    battery,
    papers,
    patents,
    assets,
    total: discovery + battery + papers + patents + assets,
  }
}
export function rankings(g: Game) {
  const ordered = g.labs
    .map((l, id) => ({ id, ...score(l, g.rulesVersion), reputation: l.reputation, rank: 0 }))
    .sort((a, b) => b.total - a.total || b.reputation - a.reputation)
  ordered.forEach((r, i) => {
    const prev = ordered[i - 1]
    r.rank = prev && prev.total === r.total && prev.reputation === r.reputation ? prev.rank : i + 1
  })
  return ordered
}
