import { ArrowUpRight, Atom, Coins, FlaskConical, Layers3, Microscope, Wallet } from 'lucide-react'
import { cards } from '../game/content'
import type { Card } from '../game/content'
import type { Lab } from '../game/engine'
import alloy from '../assets/alloy.webp'
import sulfide from '../assets/sulfide.webp'
import lfp from '../assets/lfp.webp'
import mill from '../assets/mill.webp'
import xrd from '../assets/xrd.webp'
import grant from '../assets/grant.webp'
import eis from '../assets/eis.webp'
import xps from '../assets/xps.webp'

const art = { alloy, sulfide, lfp, mill, xrd, grant, eis, xps }
const categoryIcons = { 材料: Atom, プロセス: FlaskConical, 分析: Microscope, 支援: Wallet }
export function CardArt({ card }: { card: Card }) {
  const def = cards[card],
    Icon = categoryIcons[def.category]
  return (
    <div className={'card-art art-' + card}>
      <img src={art[card]} alt="" />
      <span className="category">
        <Icon size={12} />
        {def.category}
      </span>
    </div>
  )
}
export function Hand({ lab, onCard }: { lab: Lab; onCard: (slot: number) => void }) {
  return (
    <section className="hand-area" aria-labelledby="hand-title">
      <div className="section-heading">
        <div>
          <Layers3 size={21} />
          <h2 id="hand-title">研究カード</h2>
          <span className="count">{lab.hand.length} 枚</span>
        </div>
        <span className="deck-count">
          山札 <b>{lab.deck.length}</b>
          <i /> 捨て札 <b>{lab.discard.length}</b>
        </span>
      </div>
      <div className="hand-grid">
        {lab.hand.map((card, slot) => (
          <button className="research-card" key={slot + '-' + card} onClick={() => onCard(slot)}>
            <CardArt card={card} />
            <div className="card-body">
              <h3>{cards[card].name}</h3>
              <div>
                <span>{cards[card].code}</span>
                <ArrowUpRight size={14} />
              </div>
            </div>
          </button>
        ))}
      </div>
      {!lab.hand.length && (
        <p className="empty-inline">この手札は使い切りました。次の年度にカードを補充します。</p>
      )}
    </section>
  )
}
export function Price({ ap, fee }: { ap: number; fee: number }) {
  return (
    <span className="price">
      <b>{ap} AP</b>
      <i /> <Coins size={13} /> {fee} F
    </span>
  )
}
