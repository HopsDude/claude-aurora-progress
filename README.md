# task-progress · Aurora

A Claude Code mod that shows the progress of the task you gave Claude, as an animated bar above the prompt.

![The Aurora band filling up step by step, then a sparkle sweep when the task is done](docs/aurora.gif)

In plain text:

```
◐ Translate the site  ›  Writing the footer
  ━━━━━ ━━━━━ ━━━━━ ━━━━━ ╌╌╌╌╌ ╌╌╌╌╌  3/6 · 50% · 1:24
```

- **One segment per step**, finished steps in a violet → blue → cyan → mint gradient.
- **A comet of light** travels through the step in progress; future steps are dashed.
- **Title row** with a spinner, the step in progress and a running timer.
- **Finish**: a gold sparkle sweeps the ribbon, it settles to cyan → mint, and a toast says how long it took.
- A **Hide** button; a finished bar clears itself when you send your next message.

## How it works

The mod gives Claude a tool, `task_progress`. For any task of 3 or more steps, Claude calls it at the start, after each step, and once more when done. The mod stores what it reports and draws the band.

## Install

At the prompt of a Claude Code terminal session:

```
/plugin install task-progress --marketplace HopsDude/claude-aurora-progress
```

Answer `y` to add the marketplace, then pick a scope (user scope loads it in every session).

From a shell:

```
claude plugin install task-progress --marketplace HopsDude/claude-aurora-progress
```

In the desktop app: click + next to the prompt box, then Plugins, Add marketplace with `HopsDude/claude-aurora-progress`, then Add plugin.

Then restart Claude Code, or start a new session, and give Claude any task of 3 or more steps.

## Files

- `hooks/register.tsx`: the tool, the stored state, the animation timer and the band.
- `hooks/view.mjs`: the look (colours, segments, comet, sparkle), shared with a browser preview.
- `types/index.d.ts`: the state contract.
- `tests/band.test.tsx`: checks the band draws on terminal, desktop and VS Code (`claude plugin test .`).

Note: in the VS Code panel the band may only show between replies, not while Claude is working.
