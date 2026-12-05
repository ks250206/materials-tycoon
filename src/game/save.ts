import { materials, methods } from './content'
import { newGame, step } from './engine'
import type { Command, Game, RulesVersion } from './engine'

export const storageKey = 'materials-tycoon:career:v1'
export type Career = { game: Game; commands: Command[] }
export function startCareer(seed: number, years: 10 | 20, rulesVersion: RulesVersion = 2): Career {
  return { game: newGame(seed, years, rulesVersion), commands: [] }
}
export function advance(career: Career, command: Command): Career {
  const game = step(career.game, command)
  return game === career.game ? career : { game, commands: [...career.commands, command] }
}
export function serialize({ game, commands }: Career) {
  return JSON.stringify({
    version: 1,
    rulesVersion: game.rulesVersion,
    seed: game.seed,
    years: game.years,
    commands,
  })
}
function validCommand(value: unknown): value is Command {
  if (typeof value !== 'object' || value === null || !('type' in value)) return false
  const a = value as Record<string, unknown>
  const slot = typeof a.slot === 'number' && Number.isInteger(a.slot) && a.slot >= 0 && a.slot < 5
  switch (a.type) {
    case 'roll':
    case 'end':
    case 'buy':
      return true
    case 'grant':
      return slot
    case 'mill':
      return slot && typeof a.sample === 'string'
    case 'measure':
      return (
        (slot || a.slot === undefined) &&
        typeof a.sample === 'string' &&
        methods.some((m) => m === a.method)
      )
    case 'synthesis':
      return (slot || a.slot === undefined) && materials.some((m) => m === a.material)
    case 'paper':
    case 'patent':
      return typeof a.sample === 'string'
    case 'build':
      return (
        Array.isArray(a.parts) &&
        a.parts.length === 3 &&
        a.parts.every((p) => typeof p === 'string')
      )
    case 'test':
      return typeof a.cell === 'number' && Number.isInteger(a.cell) && a.cell >= 0
    default:
      return false
  }
}
export function restore(text: string): Career {
  const data = JSON.parse(text)
  if (
    !data ||
    data.version !== 1 ||
    (data.rulesVersion !== undefined && data.rulesVersion !== 1 && data.rulesVersion !== 2) ||
    !Number.isInteger(data.seed) ||
    data.seed < 0 ||
    data.seed > 0xffffffff ||
    ![10, 20].includes(data.years) ||
    !Array.isArray(data.commands) ||
    data.commands.length > 120
  )
    throw Error('保存形式を読み込めません。')
  let career = startCareer(data.seed, data.years, data.rulesVersion ?? 1)
  for (const command of data.commands) {
    if (!validCommand(command)) throw Error('保存した操作を読み込めません。')
    const next = advance(career, command)
    if (next === career) throw Error('この研究記録を再開できません。')
    career = next
  }
  return career
}
