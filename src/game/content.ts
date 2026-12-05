export const labs = [
  { name: 'あなたの研究室', short: 'YOU', color: '#ed8053' },
  { name: '青葉材料研', short: 'AO', color: '#53aa8f' },
  { name: '蒼井電池研', short: 'AI', color: '#638ac5' },
  { name: '紫苑応用研', short: 'SH', color: '#a388c5' },
] as const

export const materials = ['alloy', 'sulfide', 'lfp'] as const
export type Material = (typeof materials)[number]
export const methods = ['xrd', 'eis', 'xps'] as const
export type Method = (typeof methods)[number]
export type Card = Material | Method | 'mill' | 'grant'
export const methodLabel = { xrd: '結晶性', eis: '輸送性', xps: '界面安定性' }
export const roles = { alloy: '負極', sulfide: '電解質', lfp: '正極' }
export const cards: Record<
  Card,
  {
    name: string
    category: '材料' | 'プロセス' | '分析' | '支援'
    code: string
    effect: string
  }
> = {
  alloy: {
    name: 'Li–Mg 合金',
    category: '材料',
    code: 'Li–Mg',
    effect: '合金負極の試料を合成する。',
  },
  sulfide: {
    name: '硫化物電解質',
    category: '材料',
    code: 'Li₆PS₅Cl',
    effect: '固体電解質の試料を合成する。',
  },
  lfp: {
    name: 'リン酸鉄リチウム',
    category: '材料',
    code: 'LiFePO₄',
    effect: 'リン酸塩正極の試料を合成する。',
  },
  mill: {
    name: 'メカニカルミリング',
    category: 'プロセス',
    code: 'MILL',
    effect: '試料を粉砕し、別の物性を持つ候補をつくる。',
  },
  xrd: {
    name: 'X線回折',
    category: '分析',
    code: 'XRD',
    effect: '結晶性を測定する。基本測定料を免除。',
  },
  eis: {
    name: '交流インピーダンス',
    category: '分析',
    code: 'EIS',
    effect: '輸送性を測定する。基本測定料を免除。',
  },
  xps: {
    name: '光電子分光',
    category: '分析',
    code: 'XPS',
    effect: '界面安定性を測定する。基本測定料を免除。',
  },
  grant: { name: '研究助成金', category: '支援', code: 'FUND', effect: '研究費を 4 F 獲得する。' },
}

export type Discount = 'synthesis' | 'measure' | 'build' | 'paper' | 'patent'
export type Tile = {
  name: string
  kind: 'hub' | 'equipment' | 'event'
  effect: string
  discount?: Discount
  cash?: number
  method?: Method
  price?: number
}
export const tiles: readonly Tile[] = [
  { name: '研究キャンパス', kind: 'hub', effect: 'スタート通過で研究費 +2 F。' },
  {
    name: '原料市場',
    kind: 'event',
    discount: 'synthesis',
    effect: 'この手番の最初の合成は 1 F 引き。',
  },
  {
    name: 'ボールミル',
    kind: 'equipment',
    discount: 'synthesis',
    effect: '共用ミルで最初の合成は 1 F 引き。',
  },
  { name: '学会', kind: 'event', discount: 'paper', effect: '最初の論文発表は 1 F 引き。' },
  {
    name: 'XRD',
    kind: 'equipment',
    method: 'xrd',
    price: 6,
    effect: '回折装置を 6 F で購入可能。',
  },
  { name: '科研費・助成金', kind: 'event', cash: 4, effect: '研究費 +4 F。' },
  {
    name: '材料合成センター',
    kind: 'hub',
    discount: 'synthesis',
    effect: '最初の合成は 1 F 引き。',
  },
  {
    name: 'SEM',
    kind: 'equipment',
    discount: 'measure',
    effect: '観察支援で最初の測定は 1 F 引き。',
  },
  { name: '共同研究', kind: 'event', cash: 2, effect: '共同研究費 +2 F。' },
  {
    name: 'XPS',
    kind: 'equipment',
    method: 'xps',
    price: 9,
    effect: '分光装置を 9 F で購入可能。',
  },
  { name: '研究イベント', kind: 'event', cash: 3, effect: '学内研究支援 +3 F。' },
  {
    name: 'DFT／計算科学',
    kind: 'equipment',
    discount: 'measure',
    effect: '計算支援で最初の測定は 1 F 引き。',
  },
  {
    name: '特許・技術センター',
    kind: 'hub',
    discount: 'patent',
    effect: '最初の特許出願は 1 F 引き。',
  },
  {
    name: '放射光施設',
    kind: 'equipment',
    discount: 'measure',
    effect: 'ビームタイムで最初の測定は 1 F 引き。',
  },
  {
    name: 'Raman',
    kind: 'equipment',
    discount: 'measure',
    effect: '分析支援で最初の測定は 1 F 引き。',
  },
  { name: '論文投稿', kind: 'event', discount: 'paper', effect: '最初の論文発表は 1 F 引き。' },
  {
    name: 'UPS／LEIPS',
    kind: 'equipment',
    discount: 'measure',
    effect: '分光支援で最初の測定は 1 F 引き。',
  },
  { name: '企業連携', kind: 'event', cash: 3, effect: '共同開発費 +3 F。' },
  {
    name: '電池試作センター',
    kind: 'hub',
    discount: 'build',
    effect: '最初のセル試作は 1 F 引き。',
  },
  {
    name: 'EIS',
    kind: 'equipment',
    method: 'eis',
    price: 5,
    effect: '電気化学装置を 5 F で購入可能。',
  },
  {
    name: 'スパッタ・成膜',
    kind: 'equipment',
    discount: 'synthesis',
    effect: '成膜支援で最初の合成は 1 F 引き。',
  },
  { name: '研究イベント', kind: 'event', cash: 3, effect: '探索助成金 +3 F。' },
  {
    name: '充放電装置',
    kind: 'equipment',
    discount: 'build',
    effect: '試作支援で最初のセル試作は 1 F 引き。',
  },
  { name: '技術移転', kind: 'event', cash: 2, effect: '技術相談料 +2 F。' },
]
export const tileKinds = { hub: '拠点', equipment: '設備', event: 'イベント' }
