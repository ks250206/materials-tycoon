import { useCallback, useEffect, useState } from 'react'
import {
  Award,
  BookOpen,
  Box,
  Boxes,
  CalendarDays,
  Check,
  ChevronRight,
  CircleHelp,
  Clock3,
  Coins,
  Flag,
  Layers3,
  Map,
  Settings2,
  Trophy,
  Zap,
} from 'lucide-react'
import type { LucideIcon } from 'lucide-react'
import { advance, restore, serialize, startCareer, storageKey } from './game/save'
import type { Career } from './game/save'
import type { Command, Game } from './game/engine'
import { Board } from './ui/Board'
import { Hand } from './ui/Cards'
import { GameOverlay } from './ui/Dialogs'
import type { Overlay } from './ui/Dialogs'
import { ActivityLog, Notebook, Ranking } from './ui/Research'
import type { NotebookTab } from './ui/Research'
import { LabList, TurnPanel } from './ui/Turn'

type Page = 'board' | 'notebook' | 'ranking'
const pages = [
  { key: 'board', name: 'キャンパス', Icon: Map },
  { key: 'notebook', name: '研究ノート', Icon: BookOpen },
  { key: 'ranking', name: '順位表', Icon: Trophy },
] as const
function initialSession() {
  const fresh = () => startCareer(crypto.getRandomValues(new Uint32Array(1))[0], 20)
  try {
    const text = localStorage.getItem(storageKey)
    return { career: text ? restore(text) : fresh(), notice: '' }
  } catch {
    return {
      career: fresh(),
      notice: '保存データを読み込めませんでした。新しいゲームを設定すると保存を再開します。',
    }
  }
}
function Stat({
  Icon,
  label,
  value,
  unit,
  color,
}: {
  Icon: LucideIcon
  label: string
  value: string | number
  unit: string
  color: string
}) {
  return (
    <div className="stat">
      <span className={'stat-icon ' + color}>
        <Icon size={17} />
      </span>
      <div>
        <small>{label}</small>
        <b>
          {value}
          <em>{unit}</em>
        </b>
      </div>
    </div>
  )
}
function Stats({ game }: { game: Game }) {
  const lab = game.labs[0]
  return (
    <div className="stats">
      <Stat
        Icon={CalendarDays}
        label="研究年度"
        value={String(game.year).padStart(2, '0')}
        unit={'/ ' + game.years}
        color="mint"
      />
      <Stat Icon={Coins} label="研究費" value={lab.funds} unit="F" color="gold" />
      <Stat Icon={Zap} label="行動力" value={lab.ap} unit="/ 3 AP" color="sky" />
      <Stat Icon={Award} label="名声" value={lab.reputation} unit="RP" color="lilac" />
    </div>
  )
}
export default function App() {
  const [initial] = useState(initialSession)
  const [career, setCareer] = useState<Career>(initial.career),
    [notice, setNotice] = useState(initial.notice)
  const game = career.game
  const [page, setPage] = useState<Page>(game.phase === 'finished' ? 'ranking' : 'board'),
    [tab, setTab] = useState<NotebookTab>('samples')
  const [overlay, setOverlay] = useState<Overlay | null>(null),
    [feedback, setFeedback] = useState('')
  useEffect(() => {
    if (notice) return
    try {
      const record = serialize(career)
      localStorage.setItem(storageKey, record)
    } catch {
      setNotice('自動保存できません。ブラウザのストレージ設定を確認してください。')
    }
  }, [career, notice])
  useEffect(() => {
    if (!feedback) return
    const id = window.setTimeout(() => setFeedback(''), 3000)
    return () => clearTimeout(id)
  }, [feedback])
  function go(p: Page) {
    setPage(p)
    window.scrollTo({ top: 0, behavior: 'instant' })
  }
  const showTile = useCallback((id: number) => setOverlay({ kind: 'tile', id }), [])
  function send(a: Command) {
    const next = advance(career, a)
    if (next === career) return
    setCareer(next)
    setOverlay(null)
    if (a.type === 'end' && next.game.phase === 'finished') {
      go('ranking')
      setFeedback('研究期間が終了しました。')
    } else if (a.type === 'end') setFeedback('第 ' + next.game.year + ' 年度が始まりました。')
    else if (a.type !== 'roll') setFeedback(next.game.log.at(-1)!.text)
  }
  function end() {
    if (game.labs[0].ap > 0) setOverlay({ kind: 'end' })
    else send({ type: 'end' })
  }
  function notebook(next: NotebookTab) {
    setTab(next)
    go('notebook')
  }
  function restart(seed: number, years: 10 | 20) {
    setCareer(startCareer(seed, years))
    setNotice('')
    setOverlay(null)
    setTab('samples')
    setFeedback('新しい研究を開始しました。')
    go('board')
  }
  return (
    <div className="app-shell">
      <header className="site-header">
        <div className="header-inner">
          <button
            className="wordmark"
            onClick={() => go('board')}
            aria-label="Materials Tycoon キャンパス"
          >
            <span className="brand-icon">
              <Boxes size={29} strokeWidth={1.85} />
            </span>
            <span>
              Materials <b>Tycoon</b>
            </span>
          </button>
          <nav aria-label="メインナビゲーション">
            {pages.map(({ key, name, Icon }) => (
              <button
                key={key}
                aria-current={page === key ? 'page' : undefined}
                onClick={() => go(key)}
              >
                <Icon size={16} />
                {name}
              </button>
            ))}
          </nav>
          <div className="header-tools">
            <button className="help-link" onClick={() => setOverlay({ kind: 'help' })}>
              <CircleHelp size={17} />
              <span>遊び方</span>
            </button>
            <i />
            <button
              className="settings-btn"
              aria-label="ゲーム設定"
              onClick={() => setOverlay({ kind: 'settings' })}
            >
              <Settings2 size={18} />
            </button>
          </div>
        </div>
      </header>
      <main className="page-wrap">
        <div className="page-intro">
          <div className="page-name">
            <h1>
              {page === 'board'
                ? '研究キャンパス'
                : page === 'notebook'
                  ? '研究ノート'
                  : game.phase === 'finished'
                    ? '最終順位'
                    : '順位表'}
            </h1>
            <span className="turn-status">
              <i />
              {game.phase === 'finished' ? '研究終了' : 'あなたの手番'}
            </span>
          </div>
          <Stats game={game} />
        </div>
        {notice && (
          <p className="save-notice" role="status">
            {notice}
          </p>
        )}
        {page === 'board' && (
          <>
            <div className="play-layout">
              <Board key={game.seed} game={game} onTile={showTile} />
              <aside className="sidebar">
                <TurnPanel
                  game={game}
                  roll={() => send({ type: 'roll' })}
                  research={() => notebook('samples')}
                  end={end}
                  onTile={() => showTile(game.labs[0].position)}
                  results={() => go('ranking')}
                />
                <LabList game={game} onRanks={() => go('ranking')} />
              </aside>
            </div>
            <Hand lab={game.labs[0]} onCard={(slot) => setOverlay({ kind: 'card', slot })} />
            <section className="panel recent-log">
              <div className="section-heading">
                <div>
                  <Clock3 size={17} />
                  <h2>研究ログ</h2>
                </div>
                <button className="subtle-link" onClick={() => notebook('log')}>
                  すべて見る
                  <ChevronRight size={14} />
                </button>
              </div>
              <ActivityLog game={game} limit={3} />
            </section>
          </>
        )}
        {page === 'notebook' && (
          <Notebook
            game={game}
            tab={tab}
            setTab={setTab}
            onAction={(action) => setOverlay({ kind: 'action', action })}
            onSupply={() => setOverlay({ kind: 'supply' })}
            onBuild={() => setOverlay({ kind: 'build' })}
            toBoard={() => go('board')}
          />
        )}
        {page === 'ranking' && (
          <>
            <Ranking game={game} onHelp={() => setOverlay({ kind: 'help' })} />
            {game.phase === 'finished' && (
              <button
                className="primary-button replay"
                onClick={() => setOverlay({ kind: 'settings' })}
              >
                <Flag size={16} />
                もう一度プレイ
              </button>
            )}
          </>
        )}
      </main>
      <footer className="page-footer">
        <div>
          <Box size={14} />
          Materials Tycoon
        </div>
        <span>
          <Layers3 size={13} />
          ワールド <b>{game.seed}</b>
        </span>
        <span>
          <Check size={14} />
          {notice ? '保存停止中' : '自動保存済み'}
        </span>
      </footer>
      {overlay && (
        <GameOverlay
          key={overlay.kind}
          view={overlay}
          game={game}
          close={() => setOverlay(null)}
          send={send}
          restart={restart}
          change={setOverlay}
        />
      )}
      <div className={'toast ' + (feedback ? 'visible' : '')} role="status">
        {feedback && (
          <>
            <Check size={16} />
            {feedback}
          </>
        )}
      </div>
    </div>
  )
}
