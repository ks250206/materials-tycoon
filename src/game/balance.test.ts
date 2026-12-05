import { describe, expect, it } from 'vite-plus/test'
import { cpuAction, newGame, rankings, score, simulateCareer, step } from './engine'
import type { Command, RulesVersion, Seats } from './engine'
import { restore, serialize } from './save'

const lineup: Seats = ['battery', 'papers', 'battery', 'patents']

describe('versioned CPU matches', () => {
  it.each([1, 2] as const)(
    'reproduces a browser campaign with an automated human seat under v%i',
    (rules) => {
      let game = newGame(123, 10, rules)
      while (game.phase !== 'finished') {
        game = step(game, { type: 'roll' })
        for (
          let decision = cpuAction(game, 0, lineup[0]);
          decision;
          decision = cpuAction(game, 0, lineup[0])
        ) {
          const next = step(game, decision)
          expect(next).not.toBe(game)
          game = next
        }
        game = step(game, { type: 'end' })
      }
      expect(simulateCareer(123, 10, lineup, rules)).toEqual(game)
    },
  )
  it('gives every lab one turn each year and rotates the lead of a new campaign', () => {
    const game = simulateCareer(237, 20, lineup)
    const moves = game.log.filter((e) => e.text.includes('マス移動'))
    let previous = 0
    for (let year = 1; year <= 20; year++) {
      const order = moves.filter((e) => e.year === year).map((e) => e.lab)
      expect(order.toSorted()).toEqual([0, 1, 2, 3])
      expect(order).toEqual([0, 1, 2, 3].map((offset) => (order[0] + offset) % 4))
      if (year === 1) expect(order[0]).toBe(0)
      if (year >= 3) expect(order[0]).toBe((previous + 1) % 4)
      previous = order[0]
    }
  })
  it('scores a second distinct evaluated stack once, while an untested stack earns no comparison credit', () => {
    const lab = newGame(1).labs[0]
    expect(score(lab, 2).battery).toBe(0)
    lab.cells.push({ parts: ['alloy', 'sulfide', 'lfp'], ratings: [80, 80, 80, 80] })
    lab.cells.push({ parts: ['alloy-mill', 'sulfide', 'lfp'] })
    expect(score(lab, 2).battery).toBe(17)
    lab.cells[1].ratings = [65, 65, 65, 65]
    expect(score(lab, 2).battery).toBe(21)
    expect(score(lab, 1).battery).toBe(20)
    lab.cells.push({ parts: ['alloy', 'sulfide-mill', 'lfp'], ratings: [100, 100, 100, 100] })
    expect(score(lab, 2).battery).toBe(25)
  })
  it('resumes pre-adjustment saves with the released rolls, opponents, scores and logs', async () => {
    const commands: Command[] = [
      { type: 'roll' },
      { type: 'synthesis', material: 'alloy', slot: 0 },
      { type: 'measure', sample: 'alloy', method: 'xrd', slot: 2 },
      { type: 'end' },
      { type: 'roll' },
      { type: 'measure', method: 'eis', sample: 'alloy' },
      { type: 'paper', sample: 'alloy' },
      { type: 'end' },
    ]
    for (let year = 3; year <= 10; year++) commands.push({ type: 'roll' }, { type: 'end' })
    const saved = JSON.stringify({ version: 1, seed: 72, years: 10, commands })
    const career = restore(saved)
    const { rulesVersion, ...releasedState } = career.game
    expect(rulesVersion).toBe(1)
    // Digest of the identical command sequence run against the published ad912ff engine.
    const digest = await crypto.subtle.digest(
      'SHA-256',
      new TextEncoder().encode(JSON.stringify(releasedState)),
    )
    expect(
      Array.from(new Uint8Array(digest), (byte) => byte.toString(16).padStart(2, '0')).join(''),
    ).toBe('206a6cfb1acece1ee75b01188d6757bfee3d09860a8becbbeb75e5e04aaa63af')
    expect(rankings(career.game)[0].total).toBe(78)
    expect(restore(serialize(career))).toEqual(career)
    expect(() => restore(JSON.stringify({ ...JSON.parse(saved), rulesVersion: 3 }))).toThrow()
  })
  it.each([1, 2] as RulesVersion[])(
    'uses only public results from rival labs in v%i decisions',
    (rules) => {
      const game = step(newGame(55, 20, rules), { type: 'roll' })
      const first = cpuAction(game, 0, 'patents')
      game.labs[1].samples.push({
        key: 'lfp',
        material: 'lfp',
        milled: false,
        paper: false,
        patent: false,
        observations: { xrd: 91 },
      })
      expect(cpuAction(game, 0, 'patents')).toEqual(first)
    },
  )
})
