import { atom, read, update } from 'claude-code'
import type { EngineInterface, Register } from 'claude-code'

import type { Task } from '../types'
import { FINISH_FRAMES, clock, view } from './view.mjs'

// The task on show, kept for the session. Change the shape tag if Task's
// fields change, so an older stored value is dropped instead of misread.
const task = atom({ plugin: 'task-progress', key: 'task' } as const, null, {
  shape: 'task-2',
})
// The animation clock: each tick redraws the band.
const tick = atom({ plugin: 'task-progress', key: 'tick' } as const, { n: 0, now: 0 })

const TOOL = 'mcp__task-progress__task_progress'
const FRAME_MS = 120

// The running animation timer, if any. Module variables reset on reload,
// so session.start starts it again for a task still on show.
let timer: { cancel: () => void } | null = null

function stop() {
  timer?.cancel()
  timer = null
}

function start($: EngineInterface) {
  if (timer) return
  timer = $.clock.every(FRAME_MS, () => {
    void (async () => {
      const now = await $.clock.now()
      const t = await update($, tick, old => ({ n: old.n + 1, now }))
      const current = await read($, task)
      // Stop once nothing moves: no task, or the finish sweep has played.
      if (current === null) stop()
      else if (current.isFinished && t.n - (current.finishFrame ?? 0) > FINISH_FRAMES + 2) stop()
    })()
  })
}

export const register: Register = on => {
  on('session.start', async ($, e, next) => {
    await $.tool.register({
      name: 'task_progress',
      title: 'Task progress',
      isDeferred: false,
      isReadOnly: true,
      description:
        'Shows the user a progress bar above the prompt for the task they gave you. ' +
        'For any task of 3 or more steps, call it once at the start (done: 0) with a short ' +
        'title and the planned number of steps, then again as each step finishes, with ' +
        'note naming the step now in progress. Call it with finished: true when the task ' +
        'is done. Change total if the plan changes.',
      whenToUse: 'At the start of a multi-step task and after each step of it.',
      inputSchema: {
        type: 'object',
        properties: {
          title: { type: 'string', description: 'The task, in a few words.' },
          total: { type: 'integer', minimum: 1, description: 'Steps planned.' },
          done: { type: 'integer', minimum: 0, description: 'Steps finished so far.' },
          note: { type: 'string', description: 'The step in progress, a few words.' },
          finished: { type: 'boolean', description: 'True when the whole task is done.' },
        },
        required: ['done'],
      },
    })

    const current = await read($, task)
    if (current !== null && !current.isFinished) start($)

    return next(e)
  })

  // Answer the tool: store what Claude reported, which redraws the band.
  on('tool.run', { tool: TOOL }, async ($, e) => {
    // The tool's arguments arrive on the event itself, beside `tool`.
    const input = e as unknown as {
      title?: string
      total?: number
      done: number
      note?: string
      finished?: boolean
    }
    const now = await $.clock.now()
    const frame = (await read($, tick)).n
    const before = await read($, task)
    const fresh = before === null || before.isFinished
    const total = Math.max(1, input.total ?? (fresh ? 1 : before.total))
    const isFinished = input.finished === true
    const next: Task = {
      title: input.title ?? (fresh ? 'Task' : before.title),
      total,
      done: isFinished ? total : Math.min(Math.max(0, input.done), total),
      note: isFinished ? '' : (input.note ?? ''),
      isFinished,
      startedAt: fresh ? now : before.startedAt,
      ...(isFinished ? { finishedAt: now, finishFrame: frame } : {}),
    }
    await update($, task, () => next)
    start($)

    if (isFinished) {
      $.ui.toast(`✦ ${next.title}: done in ${clock(now - next.startedAt)}`)
    }

    // A registered tool's result is text (or content blocks), not an object.
    return { result: `Progress shown: ${next.done}/${next.total}` }
  })

  // A finished task stays on show until the person sends their next message.
  on('prompt.submit', async ($, e, next) => {
    const current = await read($, task)
    if (current?.isFinished) {
      await update($, task, () => null)
      stop()
    }

    return next(e)
  })

  on('ui.render', { component: 'AbovePrompt' }, async ($, e, next) => {
    const current = await read($, task)
    if (current === null || e.props.hasSurvey) {
      return next(e)
    }

    const t = await read($, tick)
    const rows = view(current, t.n, t.now || current.startedAt)
    const { Box, Button, Text } = $.ui.resolve(e)

    return (
      <Box flexDirection="column">
        {rows.map((row, i) => (
          <Box key={`row-${i}`}>
            <Text>
              {row.map(seg => (
                <Text color={seg.c} weight={seg.b ? 'bold' : undefined}>
                  {seg.t}
                </Text>
              ))}
              {i === 0 ? '  ' : ''}
            </Text>
            {i === 0 && (
              <Button
                key="hide"
                label="Hide"
                onPress={async () => {
                  stop()
                  await update($, task, () => null)
                }}
              />
            )}
          </Box>
        ))}
      </Box>
    )
  })
}
