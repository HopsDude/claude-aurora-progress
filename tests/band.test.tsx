import { expect, test } from 'claude-code/testing'

const BAND = {
  plugin: 'task-progress',
  component: 'AbovePrompt',
  props: { hasSurvey: false, isCollapsed: false, isWorking: true },
} as const

test('the band draws a task on every surface', async ($, on) => {
  on('tool.register', (_, e) => ({ value: { name: e.name } }))
  on('session.start', (_, e) => ({ cwd: e.cwd }))
  on('clock.now', () => ({ value: 1_000_000 }))
  on('clock.every', () => ({ value: undefined }))
  on('ui.toast', () => ({ value: undefined }))

  await $.session.start({ cwd: '/', surface: 'vscode', isInteractive: true })
  const ran = await $.tool.call({
    tool: 'mcp__task-progress__task_progress',
    title: 'Demo task',
    total: 3,
    done: 1,
    note: 'Step two',
  })
  console.log('tool answered', JSON.stringify(ran))

  for (const surface of ['terminal', 'desktop', 'vscode'] as const) {
    const ui = await $.ui.mount({ ...BAND, surface })
    const title = await ui.find({ type: 'Text', text: /Demo task/ })
    console.log(surface, '->', title?.text ?? '(nothing drawn)')
    expect(title).toBeTruthy()
    await ui.unmount()
  }
})
