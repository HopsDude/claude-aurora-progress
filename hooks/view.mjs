/*
 * task-progress view: AURORA
 * ---------------------------------------------------------------
 * Concept   a segmented aurora ribbon, one segment per step.
 * Techniques
 *   1. per-cell colour gradient (violet > blue > cyan > mint), interpolated in RGB
 *   2. motion: a comet of light travels the step in progress; half-moon spinner
 *   3. finish choreography: a white sparkle sweep, then the ribbon settles to mint
 *   4. typographic hierarchy in one monospace line: bold title, accent note, dim meta
 * Palette   #8B5CF6 violet  #3B82F6 blue  #06B6D4 cyan  #34D399 mint
 *           track #4B5563 (dim dots), meta #9CA3AF
 * Shared by the mod (register.tsx) and the HTML preview, so the preview is exact.
 * ---------------------------------------------------------------
 */

export const PALETTE = ['#8B5CF6', '#3B82F6', '#06B6D4', '#34D399']
export const MINT = '#10B981'
export const TRACK = '#6B7280'
export const META = '#9CA3AF'
export const NOTE = '#0EA5C6'
export const SPARK = '#F59E0B'
export const BAR_WIDTH = 40
export const DONE_PALETTE = ['#06B6D4', '#14C8A0', '#10B981']
export const FILL = '━'
export const EMPTY = '╌'
export const SPINNER = ['◐', '◓', '◑', '◒']
export const FINISH_FRAMES = 14

function hex(c) {
  const n = parseInt(c.slice(1), 16)
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255]
}
function toHex([r, g, b]) {
  return '#' + [r, g, b].map(v => Math.round(Math.max(0, Math.min(255, v))).toString(16).padStart(2, '0')).join('')
}
export function mix(a, b, t) {
  const A = hex(a), B = hex(b)
  return toHex(A.map((v, i) => v + (B[i] - v) * t))
}
/** Colour at position t (0..1) along the aurora gradient. */
export function aurora(t) {
  const x = Math.max(0, Math.min(1, t)) * (PALETTE.length - 1)
  const i = Math.min(PALETTE.length - 2, Math.floor(x))
  return mix(PALETTE[i], PALETTE[i + 1], x - i)
}

export function clock(ms) {
  const s = Math.max(0, Math.floor(ms / 1000))
  const m = Math.floor(s / 60)
  return `${m}:${String(s % 60).padStart(2, '0')}`
}

/** Colour at t along the finished (cyan > mint) gradient. */
export function finale(t) {
  const P = DONE_PALETTE
  const x = Math.max(0, Math.min(1, t)) * (P.length - 1)
  const i = Math.min(P.length - 2, Math.floor(x))
  return mix(P[i], P[i + 1], x - i)
}

/** Splits BAR_WIDTH into `total` segments with one-cell gaps. */
function layout(total) {
  const gaps = total > 1 ? total - 1 : 0
  if (total > 16) return null // too many: one continuous ribbon
  const room = BAR_WIDTH - gaps
  const w = Math.floor(room / total) // every segment the same width
  const segs = []
  for (let i = 0; i < total; i++) segs.push({ start: i * (w + 1), width: w })
  return segs
}

/**
 * The band as rows of segments { t: text, c?: colour, b?: bold, d?: dim }.
 * task: { title, done, total, note, isFinished, startedAt, finishedAt }
 * frame: animation counter; finishFrame: frames since the task finished
 */
export function view(task, frame, now) {
  const { title, done, total, note, isFinished } = task
  const elapsed = clock((isFinished ? task.finishedAt : now) - task.startedAt)
  const sinceFinish = isFinished ? frame - (task.finishFrame ?? frame) : -1
  const settling = isFinished && sinceFinish < FINISH_FRAMES

  // Row 1: spinner/mark, title, note
  const head = []
  if (isFinished) {
    head.push({ t: settling ? '✦ ' : '✓ ', c: MINT, b: true })
    head.push({ t: title, b: true })
    head.push({ t: '  done in ', c: META })
    head.push({ t: elapsed, c: MINT, b: true })
  } else {
    head.push({ t: SPINNER[frame % SPINNER.length] + ' ', c: aurora((frame % 30) / 29), b: true })
    head.push({ t: title, b: true })
    if (note) {
      head.push({ t: '  ›  ', c: TRACK })
      head.push({ t: note, c: NOTE })
    }
  }

  // Row 2: the ribbon
  const cells = []
  const segs = layout(total)
  const width = segs ? segs[segs.length - 1].start + segs[segs.length - 1].width : BAR_WIDTH
  const cellAt = i => i / (width - 1)
  const sweep = settling ? Math.round((sinceFinish / (FINISH_FRAMES - 4)) * (width + 6)) - 3 : -99

  for (let i = 0; i < width; i++) {
    let state // 'done' | 'live' | 'todo' | 'gap'
    let local = 0 // position inside the live segment, 0..1
    if (segs) {
      const k = segs.findIndex(s => i >= s.start && i < s.start + s.width)
      if (k < 0) state = 'gap'
      else if (isFinished || k < done) state = 'done'
      else if (k === done) { state = 'live'; local = (i - segs[k].start) / Math.max(1, segs[k].width - 1) }
      else state = 'todo'
    } else {
      const edge = (done / total) * BAR_WIDTH
      state = isFinished || i < Math.floor(edge) ? 'done' : i < edge + 2 ? 'live' : 'todo'
    }

    if (state === 'gap') { cells.push({ t: ' ' }); continue }

    if (state === 'done') {
      let c = isFinished ? mix(aurora(cellAt(i)), finale(cellAt(i)), settling ? Math.min(1, Math.max(0, (sweep - i) / 6)) : 1) : aurora(cellAt(i))
      const dist = Math.abs(i - sweep)
      if (dist <= 3) c = mix(c, SPARK, 1 - dist / 4)
      cells.push({ t: dist === 0 ? '✦' : FILL, c, b: true })
    } else if (state === 'live') {
      // a comet of light travelling through the live segment
      const w = segs ? segs[done].width : 2
      const head = (frame % (w + 8)) - 1
      const pos = segs ? i - segs[done].start : 0
      const d = pos - head
      const base = aurora(cellAt(i))
      if (d === 0) cells.push({ t: FILL, c: mix(base, SPARK, 0.55), b: true })
      else if (d < 0 && d >= -6) cells.push({ t: FILL, c: mix(base, TRACK, -d / 8), b: true })
      else cells.push({ t: FILL, c: mix(TRACK, base, 0.4) })
    } else {
      cells.push({ t: EMPTY, c: TRACK })
    }
  }

  const percent = Math.round(((isFinished ? total : done) / total) * 100)
  const tail = [
    { t: '  ' },
    { t: `${isFinished ? total : done}/${total}`, c: isFinished ? MINT : undefined, b: true },
    { t: ' · ', c: TRACK },
    { t: `${percent}%`, c: META },
  ]
  if (!isFinished) tail.push({ t: ' · ', c: TRACK }, { t: elapsed, c: META })

  if (isFinished) cells.push({ t: ' ✦', c: settling ? SPARK : MINT, b: true })
  return [head, [{ t: '  ' }, ...merge(cells), ...tail]]
}

/** Joins neighbouring cells of one colour into one run, to keep the tree small. */
function merge(cells) {
  const out = []
  for (const c of cells) {
    const last = out[out.length - 1]
    if (last && last.c === c.c && last.b === c.b) last.t += c.t
    else out.push({ ...c })
  }
  return out
}
