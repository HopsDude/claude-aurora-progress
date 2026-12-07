import type { Task } from '../types'

export type Seg = { t: string; c?: string; b?: boolean }
export const FINISH_FRAMES: number
export function clock(ms: number): string
export function view(task: Task, frame: number, now: number): Seg[][]
