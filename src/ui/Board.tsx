import { useEffect, useRef, useState } from 'react'
import {
  Box,
  ChevronRight,
  Grid2X2,
  Layers3,
  List,
  MapPin,
  MousePointer2,
  RotateCcw,
  RotateCw,
} from 'lucide-react'
import { tileKinds, tiles } from '../game/content'
import type { Game } from '../game/engine'
import type { mountCampus } from '../campus/scene'

type Scene = ReturnType<typeof mountCampus>
export function Board({ game, onTile }: { game: Game; onTile: (i: number) => void }) {
  const host = useRef<HTMLDivElement>(null),
    scene = useRef<Scene | null>(null)
  const initial = useRef(game.labs.map((l) => l.position))
  const [list, setList] = useState(false),
    [loading, setLoading] = useState(true),
    [failed, setFailed] = useState(false)
  useEffect(() => {
    initial.current = game.labs.map((l) => l.position)
    scene.current?.move(initial.current)
  }, [game])
  useEffect(() => {
    if (list) return
    let active = true
    const fallback = () => {
      if (active) {
        setFailed(true)
        setList(true)
        setLoading(false)
      }
    }
    setLoading(true)
    import('../campus/scene')
      .then(({ mountCampus }) => {
        if (!active || !host.current) return
        scene.current = mountCampus(host.current, initial.current, onTile, fallback)
        setLoading(false)
        setFailed(false)
      })
      .catch(fallback)
    return () => {
      active = false
      scene.current?.destroy()
      scene.current = null
    }
  }, [list, onTile])
  return (
    <section className={'map-panel ' + (list ? 'list-mode' : '')} aria-label="キャンパスボード">
      <div className="map-bar">
        <div className="inline-flex items-center gap-2.5">
          <Layers3 size={19} />
          <h2>キャンパスボード</h2>
          <span className="map-count">24 マス</span>
        </div>
        <button className="map-tool mode-toggle" onClick={() => setList(!list)}>
          {list ? <Box size={15} /> : <List size={15} />}{' '}
          {list ? (failed ? '3Dを再試行' : '3D 表示') : 'マス一覧'}
        </button>
      </div>
      {list ? (
        <div className="tile-list">
          {failed && <p className="list-note">3D を表示できないため、マス一覧でプレイできます。</p>}
          {tiles.map((tile, i) => (
            <button key={i} className={'map-space ' + tile.kind} onClick={() => onTile(i)}>
              <span className="tile-number">{String(i).padStart(2, '0')}</span>
              <span>{tile.name}</span>
              {game.labs[0].position === i && <MapPin size={14} aria-label="現在地" />}
            </button>
          ))}
        </div>
      ) : (
        <>
          <div className="map-scene" ref={host} />
          {loading && <span className="map-loading">キャンパスを読み込み中…</span>}
        </>
      )}
      <div className="map-foot">
        <div className="map-legend">
          {(Object.keys(tileKinds) as (keyof typeof tileKinds)[]).map((k) => (
            <span key={k}>
              <i className={k} />
              {tileKinds[k]}
            </span>
          ))}
        </div>
        {!list && (
          <div className="map-camera">
            <span>
              <MousePointer2 size={12} />
              ドラッグで回転
            </span>
            <button
              className="map-tool"
              aria-label="視点を左に回転"
              onClick={() => scene.current?.rotate(-1)}
            >
              <RotateCcw size={15} />
            </button>
            <button
              className="map-tool"
              aria-label="視点を右に回転"
              onClick={() => scene.current?.rotate(1)}
            >
              <RotateCw size={15} />
            </button>
          </div>
        )}
      </div>
    </section>
  )
}
export function CurrentTile({ game, onClick }: { game: Game; onClick: () => void }) {
  const pos = game.labs[0].position
  return (
    <button className="current-tile" onClick={onClick}>
      <span>
        <Grid2X2 size={14} />
        現在地
      </span>
      <strong>
        {String(pos).padStart(2, '0')} · {tiles[pos].name}
      </strong>
      <ChevronRight size={14} />
    </button>
  )
}
