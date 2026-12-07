export type Task = {
  title: string
  done: number
  total: number
  note: string
  isFinished: boolean
  startedAt: number
  finishedAt?: number
  /** The animation frame the task finished on, for the sparkle sweep. */
  finishFrame?: number
}

/** The animation clock: frame number and the time it was drawn. */
export type Tick = { n: number; now: number }

declare module 'claude-code' {
  interface PluginState {
    'task-progress': { task: Shaped<Task | null>; tick: Tick }
  }
}
