import { describe, expect, it } from 'vite-plus/test'
import { tiles } from './content'
import { cellIndex, newGame, quote, rankings, step } from './engine'
import type { Action, Command, Game } from './engine'
import { advance, restore, serialize, startCareer } from './save'

function play(game: Game, command: Command) {
  const next = step(game, command)
  expect(next).not.toBe(game)
  return next
}
function getResearchTurn(seed = 72) {
  return play(newGame(seed), { type: 'roll' })
}

describe('research career', () => {
  it('preserves the turn, RNG, funds and hand on an illegal move', () => {
    const start = newGame(123)
    expect(step(start, { type: 'end' })).toBe(start)
    expect(step(start, { type: 'grant', slot: 4 })).toBe(start)
    const active = play(start, { type: 'roll' })
    expect(step(active, { type: 'roll' })).toBe(active)
    expect(step(active, { type: 'synthesis', material: 'alloy', slot: 4 })).toBe(active)
    expect(step(active, { type: 'measure', method: 'xrd', sample: 'missing' })).toBe(active)
    expect(start.labs[0].position).toBe(0)
  })
  it('charges the quoted price, tracks independent observations and prevents duplicate rewards', () => {
    let game = getResearchTurn()
    const action: Action = { type: 'synthesis', material: 'alloy', slot: 0 }
    const fee = quote(game, 0, action).fee,
      before = game.labs[0].funds
    game = play(game, action)
    expect(game.labs[0].funds).toBe(before - fee)
    expect(game.labs[0].samples[0].observations).toEqual({})
    const measure: Action = {
      type: 'measure',
      sample: 'alloy',
      method: 'xrd',
      slot: game.labs[0].hand.indexOf('xrd'),
    }
    game = play(game, measure)
    expect(game.labs[0].samples[0].observations.xrd).toBeGreaterThanOrEqual(45)
    expect(step(game, { type: 'measure', sample: 'alloy', method: 'xrd' })).toBe(game)
    expect(step(game, { type: 'paper', sample: 'alloy' })).toBe(game)
    game = play(game, { type: 'measure', sample: 'alloy', method: 'eis' })
    expect(game.labs[0].ap).toBe(0)
    expect(step(game, { type: 'paper', sample: 'alloy' })).toBe(game)
    game = play(play(game, { type: 'end' }), { type: 'roll' })
    game = play(game, { type: 'paper', sample: 'alloy' })
    expect(game.labs[0].reputation).toBe(4)
    expect(step(game, { type: 'paper', sample: 'alloy' })).toBe(game)
    expect(step(game, { type: 'patent', sample: 'alloy' })).toBe(game)
  })
  it('moves equipment rent to the owner and grants the landing discount once', () => {
    let game = getResearchTurn()
    game.labs[0].position = 6
    game.labs[1].equipment.push('eis')
    expect(quote(game, 0, { type: 'synthesis', material: 'alloy', slot: 0 }).fee).toBe(1)
    game = play(game, { type: 'synthesis', material: 'alloy', slot: 0 })
    expect(quote(game, 0, { type: 'synthesis', material: 'sulfide', slot: 0 }).fee).toBe(2)
    const ownerFunds = game.labs[1].funds,
      playerFunds = game.labs[0].funds
    game = play(game, { type: 'measure', method: 'eis', sample: 'alloy' })
    expect(game.labs[1].funds).toBe(ownerFunds + 1)
    expect(game.labs[0].funds).toBe(playerFunds - 2)
  })
  it('builds and evaluates a three-material cell from a playable opening', () => {
    let g = getResearchTurn(24)
    g = play(g, { type: 'synthesis', material: 'alloy', slot: 0 })
    g = play(g, { type: 'synthesis', material: 'sulfide', slot: 0 })
    g = play(g, { type: 'synthesis', material: 'lfp' })
    g = play(play(g, { type: 'end' }), { type: 'roll' })
    const parts: [string, string, string] = ['alloy', 'sulfide', 'lfp']
    expect(step(g, { type: 'build', parts: ['lfp', 'sulfide', 'alloy'] })).toBe(g)
    g = play(g, { type: 'build', parts })
    expect(g.labs[0].cells[0].ratings).toBeUndefined()
    g = play(play(g, { type: 'end' }), { type: 'roll' })
    g = play(g, { type: 'test', cell: 0 })
    expect(g.labs[0].cells[0].ratings).toHaveLength(4)
    expect(cellIndex(g.labs[0].cells[0].ratings!)).toBeGreaterThan(0)
    expect(step(g, { type: 'test', cell: 0 })).toBe(g)
  })
  it.each([10, 20] as const)(
    'finishes %i equal rounds and resumes the same CPU decisions and dice',
    (years) => {
      let run = startCareer(34865, years)
      for (let year = 1; year <= years; year++) {
        expect(run.game.year).toBe(year)
        run = advance(run, { type: 'roll' })
        if (year === 1) run = advance(run, { type: 'synthesis', material: 'sulfide', slot: 1 })
        run = advance(run, { type: 'end' })
        expect(
          run.game.labs.every(
            (l) => l.funds >= 0 && l.ap >= 0 && l.position >= 0 && l.position < tiles.length,
          ),
        ).toBe(true)
        if (year === 3) expect(restore(serialize(run))).toEqual(run)
      }
      expect(run.game.phase).toBe('finished')
      const moves = run.game.log.filter((e) => e.text.includes('マス移動'))
      for (let id = 0; id < 4; id++) expect(moves.filter((e) => e.lab === id)).toHaveLength(years)
      expect(restore(serialize(run))).toEqual(run)
      expect(advance(run, { type: 'roll' })).toBe(run)
      expect(rankings(run.game).every((r) => r.total >= 0 && r.total <= 100)).toBe(true)
    },
  )
  it('rejects damaged or incompatible saves', () => {
    const save = JSON.parse(serialize(startCareer(2, 10)))
    expect(() => restore(JSON.stringify({ ...save, version: 3 }))).toThrow()
    expect(() => restore(JSON.stringify({ ...save, commands: [{ type: 'end' }] }))).toThrow()
    expect(() =>
      restore(
        JSON.stringify({
          ...save,
          commands: [{ type: 'roll' }, { type: 'synthesis', material: '__proto__' }],
        }),
      ),
    ).toThrow()
  })
})
