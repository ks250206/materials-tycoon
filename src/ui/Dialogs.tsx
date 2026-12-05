import { useEffect, useId, useRef, useState } from 'react'
import type { ReactNode } from 'react'
import {
  ArrowRight,
  Atom,
  BatteryCharging,
  Check,
  Dices,
  FlaskConical,
  MapPin,
  Play,
  RotateCcw,
  Trophy,
  X,
} from 'lucide-react'
import { cards, labs, materials, methods, roles, tileKinds, tiles } from '../game/content'
import type { Card } from '../game/content'
import { cardAction, equipmentOwner, quote, sampleName } from '../game/engine'
import type { Action, Cell, Command, Game } from '../game/engine'
import { CardArt, Price } from './Cards'

export type Overlay =
  | { kind: 'help' | 'settings' | 'end' | 'supply' | 'build' }
  | { kind: 'tile'; id: number }
  | { kind: 'card'; slot: number }
  | { kind: 'action'; action: Action }

function Dialog({
  title,
  children,
  close,
}: {
  title: string
  children: ReactNode
  close: () => void
}) {
  const ref = useRef<HTMLDialogElement>(null),
    id = useId()
  useEffect(() => {
    const d = ref.current!
    d.showModal()
    return () => d.close()
  }, [])
  return (
    <dialog
      ref={ref}
      aria-labelledby={id}
      className="game-dialog"
      onCancel={(e) => {
        e.preventDefault()
        close()
      }}
      onClick={(e) => {
        if (e.target !== e.currentTarget) return
        const r = e.currentTarget.getBoundingClientRect()
        if (e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom)
          close()
      }}
    >
      <div className="dialog-title">
        <h2 id={id}>{title}</h2>
        <button aria-label="閉じる" className="icon-btn" onClick={close}>
          <X size={19} />
        </button>
      </div>
      {children}
    </dialog>
  )
}
function Confirm({
  game,
  action,
  send,
}: {
  game: Game
  action: Action
  send: (a: Command) => void
}) {
  const q = quote(game, 0, action)
  return (
    <div className="confirm-area">
      <div className="cost-line">
        <span>消費コスト</span>
        <Price ap={q.ap} fee={q.fee} />
      </div>
      {q.rental > 0 && <p>設備の所有者に利用料 1 F を支払います。</p>}
      {q.reason && <p className="reason">{q.reason}</p>}
      <button className="primary-button" disabled={!!q.reason} onClick={() => send(action)}>
        {q.title}
        <ArrowRight size={16} />
      </button>
    </div>
  )
}
function CardDetails({
  game,
  slot,
  send,
}: {
  game: Game
  slot: number
  send: (a: Command) => void
}) {
  const lab = game.labs[0],
    card = lab.hand[slot]
  const targeted = card === 'mill' || methods.some((m) => m === card)
  const candidates = lab.samples.filter((s) =>
    card === 'mill'
      ? !s.milled && !lab.samples.some((other) => other.key === s.key + '-mill')
      : !methods.some((m) => m === card && s.observations[m] !== undefined),
  )
  const [key, setKey] = useState(candidates[0]?.key ?? '')
  return (
    <>
      <CardArt card={card} />
      <p className="dialog-copy">{cards[card].effect}</p>
      {targeted && (
        <label className="field">
          対象試料
          <select value={key} onChange={(e) => setKey(e.target.value)}>
            {!candidates.length && <option value="">選択できる試料がありません</option>}
            {candidates.map((s) => (
              <option value={s.key} key={s.key}>
                {sampleName(s)}
              </option>
            ))}
          </select>
        </label>
      )}
      <Confirm game={game} action={cardAction(card, slot, key)} send={send} />
    </>
  )
}
function BuildCell({ game, send }: { game: Game; send: (a: Command) => void }) {
  const samples = game.labs[0].samples
  const [parts, setParts] = useState<Cell['parts']>(
    () => materials.map((m) => samples.find((s) => s.material === m)?.key ?? '') as Cell['parts'],
  )
  return (
    <>
      <p className="dialog-copy">
        3つの試料を選んで積層します。充放電評価で4つの性能指標がわかります。
      </p>
      {materials.map((m, i) => (
        <label className="field" key={m}>
          {roles[m]}
          <select
            value={parts[i]}
            onChange={(e) => {
              const next: Cell['parts'] = [...parts]
              next[i] = e.target.value
              setParts(next)
            }}
          >
            {!samples.some((s) => s.material === m) && <option value="">試料がありません</option>}
            {samples
              .filter((s) => s.material === m)
              .map((s) => (
                <option value={s.key} key={s.key}>
                  {sampleName(s)}
                </option>
              ))}
          </select>
        </label>
      ))}
      <Confirm game={game} action={{ type: 'build', parts }} send={send} />
    </>
  )
}
function Settings({
  game,
  restart,
}: {
  game: Game
  restart: (seed: number, years: 10 | 20) => void
}) {
  const [years, setYears] = useState<10 | 20>(game.years),
    [seed, setSeed] = useState('')
  return (
    <form
      onSubmit={(e) => {
        e.preventDefault()
        const n = seed === '' ? crypto.getRandomValues(new Uint32Array(1))[0] : Number(seed)
        restart(n, years)
      }}
    >
      <p className="dialog-copy">
        現在のワールドシード <strong className="mono">{game.seed}</strong>（ルール v
        {game.rulesVersion}）
      </p>
      {game.rulesVersion === 1 && (
        <p className="dialog-copy">
          この研究記録は開始時のルールで再開します。新しいゲームには調整版 v2 を適用します。
        </p>
      )}
      <label className="field">
        新しい研究期間
        <select value={years} onChange={(e) => setYears(Number(e.target.value) as 10 | 20)}>
          <option value={20}>標準 · 20 年度</option>
          <option value={10}>短縮 · 10 年度</option>
        </select>
      </label>
      <label className="field">
        ワールドシード
        <input
          type="number"
          step="1"
          min="0"
          max="4294967295"
          placeholder="空欄でランダム"
          value={seed}
          onChange={(e) => setSeed(e.target.value)}
        />
      </label>
      <p className="reason">開始すると、このブラウザの研究記録を新しいゲームに置き換えます。</p>
      <button className="primary-button" type="submit">
        <RotateCcw size={16} />
        新しいゲームを開始
      </button>
    </form>
  )
}
const explanations: Record<Action['type'], string> = {
  synthesis: '材料の試料を作製し、研究ノートに追加します。',
  mill: '粉砕した別の試料を追加します。',
  grant: '研究費を 4 F 獲得します。',
  measure: '測定値が研究ノートに記録され、この試料の証拠が1種類増えます。',
  paper: '異なる測定証拠2種類で論文を発表。名声 +4、論文得点 +4。',
  patent: '公開前の材料で特許を取得。名声 +2、特許得点 +4。翌年度から毎年 1 F の収入。',
  buy: '自己利用の基本測定料が無料になり、他研究室の利用ごとに 1 F を獲得。維持費は毎年 1 F。',
  build: '負極・電解質・正極からセルを試作します。',
  test: '試作セルのエネルギー、出力、寿命、界面安定性を記録します。',
}
export function GameOverlay({
  view,
  game,
  close,
  send,
  restart,
  change,
}: {
  view: Overlay
  game: Game
  close: () => void
  send: (a: Command) => void
  restart: (seed: number, years: 10 | 20) => void
  change: (o: Overlay) => void
}) {
  let title: string, body: ReactNode
  switch (view.kind) {
    case 'help':
      title = '遊び方'
      body = (
        <>
          <p className="dialog-copy">
            研究室を率い、{game.years} 年間で3つの CPU 研究室と総合得点を競います。
          </p>
          <div className="help-steps">
            {[
              {
                Icon: Dices,
                name: 'ダイスで移動',
                text: '24マスのキャンパスを周回。到着先に応じて研究費や割引、装置の購入機会が得られます。',
              },
              {
                Icon: FlaskConical,
                name: '材料をつくり、測る',
                text: '毎年3 AP。手札で材料を合成し、研究ノートから XRD・EIS・XPS を選んで物性を調べます。',
              },
              {
                Icon: BatteryCharging,
                name: '研究を成果にする',
                text: '2種類の測定で論文・特許へ。負極・電解質・正極が揃えば、セルを試作して充放電を評価できます。',
              },
              {
                Icon: Trophy,
                name: '得点を競う',
                text:
                  '材料発見25点、電池性能25点、論文20点、特許20点、資産10点。同点は名声で判定します。' +
                  (game.rulesVersion === 2
                    ? '電池は最高総合指標の21%を四捨五入し、異なる2構成の評価で一度だけ4点を加算します。'
                    : ''),
              },
            ].map(({ Icon, name, text }) => (
              <div key={name}>
                <Icon size={19} />
                <div>
                  <h3>{name}</h3>
                  <p>{text}</p>
                </div>
              </div>
            ))}
          </div>
          <p className="dialog-copy">
            {game.rulesVersion === 2
              ? '初年度はあなたが先手。2年度目の先手はシードで決まり、以降は毎年度ひとつ隣の研究室に交代します。CPUの手番は自動で進みます。'
              : '年度を終えるとCPUが行動します。'}{' '}
            年度ごとに予算と手札を更新し、操作後はこのブラウザに自動保存します。
          </p>
          <button className="primary-button" onClick={close}>
            <Check size={16} />
            閉じる
          </button>
        </>
      )
      break
    case 'settings':
      title = 'ゲーム設定'
      body = <Settings game={game} restart={restart} />
      break
    case 'end':
      title = 'この年度を終えますか？'
      body = (
        <>
          <p className="dialog-copy">
            残り {game.labs[0].ap} AP は年度末に失効します。この手番を確定します。
          </p>
          <button className="primary-button" onClick={() => send({ type: 'end' })}>
            <Play size={16} />
            年度を終える
          </button>
        </>
      )
      break
    case 'card': {
      const card: Card = game.labs[0].hand[view.slot]
      title = cards[card].name
      body = <CardDetails game={game} slot={view.slot} send={send} />
      break
    }
    case 'supply':
      title = '共用試薬で合成'
      body = (
        <>
          <p className="dialog-copy">
            手札を使わずに基本試料を合成できます。通常より研究費が 1 F 多くかかります。
          </p>
          <div className="supply-list">
            {materials.map((m) => (
              <button
                key={m}
                onClick={() =>
                  change({ kind: 'action', action: { type: 'synthesis', material: m } })
                }
              >
                <Atom size={18} />
                <span>
                  {cards[m].name}
                  <small>{roles[m]}</small>
                </span>
                <ArrowRight size={15} />
              </button>
            ))}
          </div>
        </>
      )
      break
    case 'build':
      title = 'セルを試作'
      body = <BuildCell game={game} send={send} />
      break
    case 'tile': {
      const t = tiles[view.id],
        owner = t.method ? equipmentOwner(game, t.method) : -1
      title = t.name
      body = (
        <>
          <div className="tile-detail">
            <MapPin size={18} />
            <span>
              マス {String(view.id).padStart(2, '0')} · {tileKinds[t.kind]}
            </span>
          </div>
          <p className="dialog-copy">{t.effect}</p>
          {t.method && (
            <p className="dialog-copy">所有者　{owner === -1 ? '未購入' : labs[owner].name}</p>
          )}
          {t.method && game.labs[0].position === view.id && owner === -1 ? (
            <>
              <p className="dialog-copy">{explanations.buy}</p>
              <Confirm game={game} action={{ type: 'buy' }} send={send} />
            </>
          ) : (
            <button className="secondary-button" onClick={close}>
              閉じる
            </button>
          )}
        </>
      )
      break
    }
    case 'action': {
      const a = view.action
      title = quote(game, 0, a).title
      const s = 'sample' in a ? game.labs[0].samples.find((s) => s.key === a.sample) : undefined
      body = (
        <>
          {s && (
            <div className="tile-detail">
              <FlaskConical size={16} />
              {sampleName(s)}
            </div>
          )}
          <p className="dialog-copy">{explanations[a.type]}</p>
          <Confirm game={game} action={a} send={send} />
        </>
      )
      break
    }
  }
  return (
    <Dialog title={title} close={close}>
      {body}
    </Dialog>
  )
}
