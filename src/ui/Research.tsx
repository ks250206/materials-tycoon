import {
  Activity,
  ArrowRight,
  BatteryCharging,
  BookOpen,
  ChevronRight,
  CircleHelp,
  Clock3,
  FileText,
  FlaskConical,
  Layers3,
  Microscope,
  Plus,
  ScrollText,
  Trophy,
} from 'lucide-react'
import { cards, labs, methodLabel, methods, roles } from '../game/content'
import {
  cellIndex,
  equipmentOwner,
  evidence,
  rankings,
  ratingNames,
  sampleName,
} from '../game/engine'
import type { Action, Game } from '../game/engine'

export type NotebookTab = 'samples' | 'cells' | 'log'
export function ActivityLog({ game, limit }: { game: Game; limit?: number }) {
  const entries = game.log.slice(limit ? -limit : 0).reverse()
  return (
    <ol className="activity-list">
      {entries.map((entry, i) => (
        <li key={game.log.length - i}>
          <span className="log-year">Y{String(entry.year).padStart(2, '0')}</span>
          <i style={{ background: labs[entry.lab].color }} />
          <b>{labs[entry.lab].name}</b>
          <span>{entry.text}</span>
        </li>
      ))}
    </ol>
  )
}
export function Notebook({
  game,
  tab,
  setTab,
  onAction,
  onSupply,
  onBuild,
  toBoard,
}: {
  game: Game
  tab: NotebookTab
  setTab: (t: NotebookTab) => void
  onAction: (a: Action) => void
  onSupply: () => void
  onBuild: () => void
  toBoard: () => void
}) {
  const lab = game.labs[0]
  return (
    <section className="workbench">
      <div className="notebook-tabs" aria-label="研究ノートの表示">
        {(
          [
            { key: 'samples', label: '材料試料', Icon: FlaskConical },
            { key: 'cells', label: '電池セル', Icon: BatteryCharging },
            { key: 'log', label: '研究ログ', Icon: Clock3 },
          ] as const
        ).map(({ key, label, Icon }) => (
          <button aria-pressed={tab === key} onClick={() => setTab(key)} key={key}>
            <Icon size={16} />
            {label}
          </button>
        ))}
      </div>
      {tab === 'samples' && (
        <>
          <div className="section-heading">
            <div>
              <BookOpen size={20} />
              <h2>試料ライブラリ</h2>
              <span className="count">{lab.samples.length} 件</span>
            </div>
            <button className="secondary-button" onClick={onSupply}>
              <Plus size={15} />
              共用試薬で合成
            </button>
          </div>
          {!lab.samples.length ? (
            <div className="empty-state">
              <FlaskConical size={36} />
              <h3>最初の試料を合成しよう</h3>
              <p>手札の材料カードか共用試薬を選ぶと、ここに試料と測定記録が残ります。</p>
              <button className="text-button" onClick={toBoard}>
                研究カードを見る
                <ArrowRight size={15} />
              </button>
            </div>
          ) : (
            <div className="sample-grid">
              {lab.samples.map((s) => (
                <article className="sample-panel" key={s.key}>
                  <div className="sample-header">
                    <div>
                      <span className="sample-role">{roles[s.material]}</span>
                      <h3>{sampleName(s)}</h3>
                    </div>
                    <span className="formula">{cards[s.material].code}</span>
                  </div>
                  <div className="readings">
                    {methods.map((method) => (
                      <button
                        disabled={s.observations[method] !== undefined}
                        key={method}
                        onClick={() => onAction({ type: 'measure', sample: s.key, method })}
                      >
                        <small>
                          {method.toUpperCase()} · {methodLabel[method]}
                        </small>
                        <strong>{s.observations[method] ?? '?'}</strong>
                        <span>
                          {s.observations[method] === undefined ? (
                            <>
                              <Microscope size={12} />
                              測定する
                            </>
                          ) : (
                            '測定済み'
                          )}
                        </span>
                      </button>
                    ))}
                  </div>
                  <div className="work-actions">
                    <span>証拠 {evidence(s)} / 3</span>
                    <button
                      onClick={() => onAction({ type: 'paper', sample: s.key })}
                      disabled={s.paper}
                    >
                      <FileText size={13} />
                      {s.paper ? '発表済み' : '論文発表'}
                    </button>
                    <button
                      onClick={() => onAction({ type: 'patent', sample: s.key })}
                      disabled={s.patent}
                    >
                      <ScrollText size={13} />
                      {s.patent ? '取得済み' : '特許出願'}
                    </button>
                  </div>
                </article>
              ))}
            </div>
          )}
          <section className="panel equipment-panel">
            <div className="panel-title">
              <div>
                <Microscope size={17} />
                <h2>測定設備</h2>
              </div>
            </div>
            <div className="equipment-grid">
              {methods.map((m) => {
                const id = equipmentOwner(game, m)
                return (
                  <div key={m}>
                    <strong>{m.toUpperCase()}</strong>
                    <span>{id === -1 ? '共用設備' : labs[id].name + ' 所有'}</span>
                  </div>
                )
              })}
            </div>
          </section>
        </>
      )}
      {tab === 'cells' && (
        <>
          <div className="section-heading">
            <div>
              <BatteryCharging size={20} />
              <h2>試作セル</h2>
              <span className="count">{lab.cells.length} 件</span>
            </div>
            <button className="secondary-button" onClick={onBuild}>
              <Plus size={15} />
              セルを試作
            </button>
          </div>
          {game.rulesVersion === 2 && (
            <p className="dialog-copy">
              {lab.cells.filter((cell) => cell.ratings).length >= 2
                ? '異なる2構成の比較評価を達成。電池得点に4点を加算済みです。'
                : '異なる2構成のセルを充放電評価すると、最高性能による得点に一度だけ4点を加算します。'}
            </p>
          )}
          {!lab.cells.length ? (
            <div className="empty-state">
              <Layers3 size={37} />
              <h3>材料を組み合わせて電池へ</h3>
              <p>負極・電解質・正極の試料を1つずつ合成すると、セルを試作できます。</p>
              <button className="text-button" onClick={onBuild}>
                セル構成を選ぶ
                <ChevronRight size={14} />
              </button>
            </div>
          ) : (
            <div className="sample-grid">
              {lab.cells.map((c, i) => (
                <article className="sample-panel" key={i}>
                  <div className="sample-header">
                    <h3>試作セル {String(i + 1).padStart(2, '0')}</h3>
                    <span className="sample-role">{c.ratings ? '評価済み' : '未評価'}</span>
                  </div>
                  <div className="cell-stack">
                    {c.parts.map((key) => (
                      <span key={key}>{sampleName(lab.samples.find((s) => s.key === key)!)}</span>
                    ))}
                  </div>
                  {c.ratings ? (
                    <>
                      <div className="rating-bars">
                        {c.ratings.map((r, j) => (
                          <div key={j}>
                            <span>{ratingNames[j]}</span>
                            <i>
                              <b style={{ width: r + '%' }} />
                            </i>
                            <strong>{r}</strong>
                          </div>
                        ))}
                      </div>
                      <p className="index-result">
                        総合指標 <b>{cellIndex(c.ratings)}</b> / 100
                      </p>
                    </>
                  ) : (
                    <button
                      className="secondary-button"
                      onClick={() => onAction({ type: 'test', cell: i })}
                    >
                      <Activity size={15} />
                      充放電を評価
                    </button>
                  )}
                </article>
              ))}
            </div>
          )}
        </>
      )}
      {tab === 'log' && (
        <div className="panel notebook-log">
          <div className="section-heading">
            <div>
              <Clock3 size={19} />
              <h2>研究ログ</h2>
            </div>
            <span className="muted">{game.log.length} 件</span>
          </div>
          <ActivityLog game={game} />
        </div>
      )}
    </section>
  )
}
export function Ranking({ game, onHelp }: { game: Game; onHelp: () => void }) {
  const final = game.phase === 'finished'
  return (
    <section className="panel ranking">
      <div className="section-heading">
        <div>
          <Trophy size={20} />
          <h2>{final ? '最終成績' : '現在の成績'}</h2>
        </div>
        <button className="subtle-link" onClick={onHelp}>
          <CircleHelp size={15} />
          得点のルール
        </button>
      </div>
      <div className="table-scroll">
        <table>
          <thead>
            <tr>
              {['順位', '研究室', '材料発見', '電池性能', '論文', '特許', '資産', '合計'].map(
                (t) => (
                  <th key={t}>{t}</th>
                ),
              )}
            </tr>
          </thead>
          <tbody>
            {rankings(game).map((r) => (
              <tr className={r.id === 0 ? 'human' : ''} key={r.id}>
                <td>
                  <strong>{String(r.rank).padStart(2, '0')}</strong>
                </td>
                <th>
                  <i style={{ backgroundColor: labs[r.id].color }} />
                  {labs[r.id].name}
                </th>
                {[r.discovery, r.battery, r.papers, r.patents, r.assets].map((v, i) => (
                  <td key={i}>{v}</td>
                ))}
                <td>
                  <b>{r.total}</b> pt
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </section>
  )
}
