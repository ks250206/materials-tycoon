import {
  ArrowRight,
  ChevronRight,
  Dices,
  FlaskConical,
  Flag,
  Trophy,
  UsersRound,
} from 'lucide-react'
import { labs, tiles } from '../game/content'
import { score } from '../game/engine'
import type { Game } from '../game/engine'
import { CurrentTile } from './Board'

function Face({ side, pips }: { side: string; pips: number }) {
  const layout = [[4], [0, 8], [0, 4, 8], [0, 2, 6, 8], [0, 2, 4, 6, 8], [0, 2, 3, 5, 6, 8]]
  return (
    <span className={'die-face face-' + side}>
      {layout[pips - 1].map((n) => (
        <i key={n} style={{ gridArea: Math.floor(n / 3) + 1 + ' / ' + ((n % 3) + 1) }} />
      ))}
    </span>
  )
}
function Die({ value }: { value: number | null }) {
  return (
    <div className="die-stage" aria-hidden="true">
      <div className={'die ' + (value ? 'rolled' : '')} key={value}>
        <Face side="front" pips={value ?? 5} />
        <Face side="right" pips={value === 3 ? 2 : 3} />
        <Face side="top" pips={value === 1 ? 4 : 1} />
      </div>
    </div>
  )
}
export function TurnPanel({
  game,
  roll,
  research,
  end,
  onTile,
  results,
}: {
  game: Game
  roll: () => void
  research: () => void
  end: () => void
  onTile: () => void
  results: () => void
}) {
  const moving = game.phase === 'roll',
    done = game.phase === 'finished',
    spent = game.labs[0].ap === 0
  return (
    <section className="panel turn-panel">
      <div className="panel-title">
        <div>
          <Dices size={18} />
          <h2>ターン操作</h2>
        </div>
        <span className="phase-tag">
          {done ? '終了' : moving ? '移動フェーズ' : '研究フェーズ'}
        </span>
      </div>
      <div className="turn-instruction">
        <Die value={game.die} />
        <div>
          <h3>{done ? '研究期間が終了' : moving ? 'ダイスを振ろう' : game.die + ' マス移動'}</h3>
          <p>
            {done
              ? '最終得点を確認しましょう。'
              : moving
                ? '出目の数だけ、キャンパスを時計回りに進みます。'
                : tiles[game.labs[0].position].effect}
          </p>
        </div>
      </div>
      <button
        className="primary-button turn-button"
        onClick={done ? results : moving ? roll : spent ? end : research}
      >
        {done ? (
          <Trophy size={17} />
        ) : moving ? (
          <Dices size={18} />
        ) : spent ? (
          <Flag size={16} />
        ) : (
          <FlaskConical size={17} />
        )}
        {done
          ? '最終順位を見る'
          : moving
            ? 'ダイスを振る'
            : spent
              ? '年度を終える'
              : '研究を進める'}
        <ArrowRight size={17} />
      </button>
      {!moving && !done && !spent && (
        <button className="end-link" onClick={end}>
          年度を終える
          <ChevronRight size={13} />
        </button>
      )}
      <CurrentTile game={game} onClick={onTile} />
    </section>
  )
}
export function LabList({ game, onRanks }: { game: Game; onRanks: () => void }) {
  return (
    <section className="panel lab-list">
      <div className="panel-title">
        <div>
          <UsersRound size={17} />
          <h2>参加研究室</h2>
        </div>
        <button className="subtle-link" onClick={onRanks}>
          順位表
          <ChevronRight size={13} />
        </button>
      </div>
      {game.labs.map((lab, i) => (
        <div className="lab-row" key={i}>
          <span className="lab-token" style={{ backgroundColor: labs[i].color }}>
            <FlaskConical size={14} />
          </span>
          <span>{labs[i].name}</span>
          <small className={i === 0 ? 'you' : ''}>{i === 0 ? 'YOU' : 'CPU'}</small>
          <b>
            {score(lab, game.rulesVersion).total}
            <em> pt</em>
          </b>
        </div>
      ))}
    </section>
  )
}
