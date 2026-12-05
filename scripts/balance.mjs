// Node 26 runs the same TypeScript engine used by the browser.
import { once } from 'node:events'
import { createWriteStream } from 'node:fs'
import { mkdir, writeFile } from 'node:fs/promises'
import path from 'node:path'
import { pipeline } from 'node:stream/promises'
import { parseArgs } from 'node:util'
import { createGzip } from 'node:zlib'
import { cellIndex, rankings, simulateCareer, strategies } from '../src/game/engine.ts'

const { values } = parseArgs({
  options: {
    out: { type: 'string', default: 'docs/balance' },
    split: { type: 'string', default: 'both' },
    worlds: { type: 'string' },
  },
})
const splits = {
  tuning: { start: 0, worlds: 256 },
  validation: { start: 1_000_000, worlds: 512 },
}
if (!['both', ...Object.keys(splits)].includes(values.split))
  throw Error('Use --split tuning, validation or both.')
if (
  values.worlds !== undefined &&
  (!Number.isInteger(Number(values.worlds)) ||
    Number(values.worlds) < 1 ||
    Number(values.worlds) > 1_000_000)
)
  throw Error('Use --worlds 1..1000000.')

// Four seats, all three production styles present. Each style is doubled equally often.
const lineups = []
for (const first of strategies)
  for (const second of strategies) {
    for (const third of strategies)
      for (const fourth of strategies) {
        const seats = [first, second, third, fourth]
        if (new Set(seats).size === strategies.length) lineups.push(seats)
      }
  }
const metrics = [
  'total',
  'discovery',
  'battery',
  'papers',
  'patents',
  'assets',
  'reputation',
  'testedCells',
]
function record(groups, key, entry, winners) {
  if (!groups.has(key))
    groups.set(key, { entries: 0, solo: 0, joint: 0, wins: 0, sums: metrics.map(() => 0) })
  const group = groups.get(key)
  group.entries++
  if (entry.rank === 1) {
    group.wins += 1 / winners
    if (winners === 1) group.solo++
    else group.joint++
  }
  metrics.forEach((field, i) => {
    group.sums[i] += entry[field]
  })
}
const mean = (numbers) => numbers.reduce((a, b) => a + b, 0) / numbers.length
function interval(numbers) {
  const avg = mean(numbers)
  if (numbers.length === 1) return ['', '']
  const variance = numbers.reduce((sum, v) => sum + (v - avg) ** 2, 0) / (numbers.length - 1)
  const margin = 1.96 * Math.sqrt(variance / numbers.length)
  return [avg - margin, avg + margin]
}
function csvRow(fields) {
  return fields.map((v) => (typeof v === 'number' ? +v.toFixed(6) : v)).join(',') + '\n'
}

// CPU policies do not consult the scoreboard. Rescore the same completed games when
// comparing the size of a one-time bonus, keeping every decision and roll paired.
function compareBonuses(comparisons, game, seats, standings) {
  const scores = standings.map((entry) => {
    const tested = game.labs[entry.id].cells.filter((cell) => cell.ratings)
    return {
      strategy: seats[entry.id],
      other: entry.total - entry.battery,
      reputation: entry.reputation,
      best: Math.max(0, ...tested.map((cell) => cellIndex(cell.ratings))),
      compared: tested.length >= 2,
    }
  })
  for (const bonus of [2, 3, 4, 5]) {
    const ranked = scores
      .map((s) => ({
        ...s,
        total: s.other + Math.round((s.best * (25 - bonus)) / 100) + (s.compared ? bonus : 0),
      }))
      .sort((a, b) => b.total - a.total || b.reputation - a.reputation)
    const first = ranked.filter(
      (r) => r.total === ranked[0].total && r.reputation === ranked[0].reputation,
    )
    for (const r of ranked) {
      const key = [game.years, bonus, r.strategy].join(',')
      if (!comparisons.has(key)) comparisons.set(key, { entries: 0, wins: 0 })
      const row = comparisons.get(key)
      row.entries++
      if (first.includes(r)) row.wins += 1 / first.length
    }
  }
}

async function runSplit(name, start, worlds) {
  const gzip = createGzip({ level: 6 })
  const raw = pipeline(gzip, createWriteStream(path.join(values.out, name + '-matches.csv.gz')))
  gzip.write(
    csvRow([
      'seed',
      'years',
      'rules',
      'lineup',
      'seat',
      'strategy',
      'rank',
      'first_place_count',
      ...metrics,
    ]),
  )
  const blocks = new Map()
  const comparisons = new Map()
  for (let index = 0; index < worlds; index++) {
    // Multiplication by an odd number is a permutation of all uint32 values.
    const seed = (Math.imul(0x9e3779b1, start + index) + 0x243f6a88) >>> 0
    const world = new Map()
    let rows = ''
    for (const years of [10, 20])
      for (const rules of [1, 2]) {
        for (const seats of lineups) {
          const game = simulateCareer(seed, years, seats, rules)
          const result = rankings(game)
          if (name === 'tuning' && index < 160 && rules === 2)
            compareBonuses(comparisons, game, seats, result)
          const winners = result.filter((r) => r.rank === 1).length
          const lineup = seats.join('+')
          const campaign = strategies.every((strategy, i) => seats[i + 1] === strategy)
          for (const r of result) {
            const strategy = seats[r.id],
              seat = r.id + 1
            const entry = {
              ...r,
              testedCells: game.labs[r.id].cells.filter((cell) => cell.ratings).length,
            }
            rows += csvRow([
              seed,
              years,
              rules,
              lineup,
              seat,
              strategy,
              r.rank,
              winners,
              ...metrics.map((k) => entry[k]),
            ])
            record(world, [years, rules, 'strategy', strategy].join(','), entry, winners)
            record(world, [years, rules, 'seat', seat].join(','), entry, winners)
            if (campaign)
              record(world, [years, rules, 'campaign_seat', seat].join(','), entry, winners)
          }
        }
      }
    if (!gzip.write(rows)) await once(gzip, 'drain')
    for (const [key, block] of world) {
      if (!blocks.has(key)) blocks.set(key, [])
      blocks.get(key).push(block)
    }
  }
  gzip.end()
  await raw
  if (comparisons.size) {
    let sensitivity = csvRow([
      'years',
      'comparison_bonus',
      'strategy',
      'worlds',
      'entries',
      'win_rate_pct',
    ])
    for (const key of [...comparisons.keys()].sort()) {
      const record = comparisons.get(key)
      sensitivity += csvRow([
        ...key.split(','),
        Math.min(160, worlds),
        record.entries,
        (100 * record.wins) / record.entries,
      ])
    }
    await writeFile(path.join(values.out, 'tuning-bonuses.csv'), sensitivity)
  }
  const headers = [
    'years',
    'rules',
    'group',
    'member',
    'worlds',
    'entries',
    'solo_wins',
    'shared_firsts',
    'win_credit',
    'win_rate_pct',
    'ci95_low',
    'ci95_high',
    'paired_change_pp',
    'change_ci95_low',
    'change_ci95_high',
    ...metrics.map((k) => 'mean_' + k),
  ]
  let summary = csvRow(headers)
  for (const key of [...blocks.keys()].sort()) {
    const [years, rules, group, member] = key.split(',')
    const sample = blocks.get(key)
    const rates = sample.map((b) => (100 * b.wins) / b.entries)
    const total = (field) => sample.reduce((sum, b) => sum + b[field], 0)
    const bounds = interval(rates).map((v) => (v === '' ? '' : Math.max(0, Math.min(100, v))))
    let paired = ['', '', '']
    if (rules === '2') {
      const before = blocks.get([years, 1, group, member].join(','))
      const diff = rates.map((r, i) => r - (100 * before[i].wins) / before[i].entries)
      paired = [mean(diff), ...interval(diff)]
    }
    summary += csvRow([
      years,
      rules,
      group,
      member,
      worlds,
      total('entries'),
      total('solo'),
      total('joint'),
      total('wins'),
      mean(rates),
      ...bounds,
      ...paired,
      ...metrics.map((_, i) => mean(sample.map((b) => b.sums[i] / b.entries))),
    ])
  }
  await writeFile(path.join(values.out, name + '-summary.csv'), summary)
  console.log(name, worlds, 'worlds,', worlds * lineups.length * 2 * 2, 'completed matches')
  console.table(
    summary
      .trim()
      .split('\n')
      .slice(1)
      .map((line) => Object.fromEntries(line.split(',').map((v, i) => [headers[i], v])))
      .filter((r) => r.group === 'strategy')
      .map((r) => ({
        years: r.years,
        rules: r.rules,
        strategy: r.member,
        'win %': (+r.win_rate_pct).toFixed(2),
        'mean points': (+r.mean_total).toFixed(2),
      })),
  )
}
await mkdir(values.out, { recursive: true })
for (const [name, config] of Object.entries(splits)) {
  if (values.split === 'both' || values.split === name)
    await runSplit(name, config.start, Number(values.worlds ?? config.worlds))
}
