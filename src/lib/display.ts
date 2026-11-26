export type CapacityState = 'low' | 'moderate' | 'high' | 'rest'

const limits: Record<CapacityState, number> = { rest: 0, low: 1, moderate: 2, high: 3 }

export function isCapacityState(value: unknown): value is CapacityState {
  return typeof value === 'string' && Object.hasOwn(limits, value)
}

export function visibleTasks<T extends { is_anchor: boolean }>(tasks: T[], capacity: CapacityState): T[] {
  return [...tasks.filter(task => task.is_anchor), ...tasks.filter(task => !task.is_anchor).slice(0, limits[capacity])]
}
