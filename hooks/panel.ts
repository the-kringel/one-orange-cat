// Pure helpers: the "shipped!" cheers that make the cat dance, step reports, and the
// yarn balls the band and the crew pane draw progress with.

import { CAT_CSS, cat } from './cat-art.mjs'

// --- celebrations ------------------------------------------------------------

const SHIP_COMMANDS: ReadonlyArray<[RegExp, string]> = [
  [/\bgh\s+pr\s+merge\b/, 'PR merged!'],
  [/\bgh\s+pr\s+create\b/, 'PR opened!'],
  [/\bgh\s+release\s+create\b/, 'released!'],
  [/\b(?:npm|pnpm|yarn|cargo|twine|gem)\s+publish\b|\bpoetry\s+publish\b/, 'published!'],
  [
    /\b(?:vercel|netlify|firebase|flyctl|fly|wrangler|railway|surge|amplify)\b[^|;&]*\b(?:deploy|--prod|publish|up)\b|\bvercel\s+--prod\b|\bkubectl\s+(?:apply|rollout)\b|\bterraform\s+apply\b|\bhelm\s+(?:install|upgrade)\b|\bdocker\s+push\b|\baz\s+\w+\s+deploy\b|\bgcloud\s+\w+\s+deploy\b/,
    'deployed!',
  ],
  [/\bgit\s+(?:-\S+\s+\S+\s+)*push\b/, 'pushed!'],
  [/\bgit\s+(?:-\S+\s+\S+\s+)*commit\b(?![^|;&]*--dry-run)/, 'committed!'],
]

const SHIP_TOOLS: ReadonlyArray<[RegExp, string]> = [
  [/merge_?(?:pull_?request|pr)\b/i, 'PR merged!'],
  [/create_?(?:pull_?request|pr)\b/i, 'PR opened!'],
  [/create_?deployment|deploy|promote|rolling_release/i, 'deployed!'],
  [/create_?release/i, 'released!'],
  [/push_?files|create_?commit/i, 'committed!'],
]

/** What a successful tool call shipped, if it shipped anything. */
export function shipped(tool: string, input: Record<string, unknown>): string | null {
  if (/^(Bash|PowerShell)$/.test(tool)) {
    const command = typeof input.command === 'string' ? input.command : ''
    for (const [re, cheer] of SHIP_COMMANDS) if (re.test(command)) return cheer
    return null
  }
  if (/^mcp__/.test(tool) || tool.includes('__')) {
    for (const [re, cheer] of SHIP_TOOLS) if (re.test(tool)) return cheer
  }
  return null
}

/** A savvy-progress style step report: `{ done, total?, note? }` on a tool named like `step` or `progress`. */
export function progressReport(
  tool: string,
  input: Record<string, unknown>,
): { done: number; total?: number; note?: string } | null {
  if (!/(?:^|_)(?:step|progress)$|savvy-progress/i.test(tool)) return null
  const done = input.done
  if (typeof done !== 'number' || !Number.isFinite(done)) return null
  const total = typeof input.total === 'number' && input.total > 0 ? input.total : undefined
  const note = typeof input.note === 'string' ? input.note.slice(0, 60) : undefined
  return { done, total, note }
}

// --- formatting --------------------------------------------------------------

export function duration(ms: number): string {
  const s = Math.max(0, Math.round(ms / 1000))
  if (s < 60) return `${s}s`
  const m = Math.floor(s / 60)
  if (m < 60) return `${m}m`
  const h = Math.floor(m / 60)
  if (h < 48) return `${h}h${String(m % 60).padStart(2, '0')}m`
  return `${Math.floor(h / 24)}d`
}

// --- the yarn ball, drawn ----------------------------------------------------

const THREAD = '#d97757'
const BALL_DARK = '#a9502f'
const BALL_LIGHT = '#f0a37f'
const TODO = '#8a8580'
const WAIT = '#e5484d'

function ballAt(x: number, y: number, colour: string): string {
  // A ball of yarn: a filled circle with wound strands across it.
  return (
    `<g transform="translate(${x.toFixed(1)} ${y})">` +
    `<circle r="6.5" fill="${colour}"/>` +
    `<path d="M-5 -3 Q0 -6 5 -3 M-6 1 Q0 -3 6 1 M-5 4 Q0 1 5 4" fill="none" stroke="${BALL_DARK}" stroke-width="1.1"/>` +
    `<path d="M-2 -6 Q-5 0 -2 6" fill="none" stroke="${BALL_LIGHT}" stroke-width="0.9"/>` +
    `</g>`
  )
}

export type YarnState = 'working' | 'waiting' | 'done' | 'failed'

/**
 * A yarn ball unrolling its thread from left to right as work gets done, as SVG markup
 * for a strip `width` wide whose middle line is at `y`. With no known end
 * (`fraction` undefined) the ball rolls to and fro on a dashed line; a finished
 * worker's thread is wound all the way out, a waiting one's is red.
 */
export function yarnGroup(x: number, y: number, width: number, fraction: number | undefined, state: YarnState = 'working'): string {
  const x0 = x + 7
  const x1 = x + width - 8
  const colour = state === 'waiting' || state === 'failed' ? WAIT : THREAD
  const f = state === 'done' ? 1 : fraction
  if (f === undefined) {
    const span = Math.round(x1 - x0)
    return (
      `<style>.yb${span}{animation:yr${span} 2.4s ease-in-out infinite alternate}` +
      `@keyframes yr${span}{from{transform:translateX(0)}to{transform:translateX(${span}px)}}` +
      `@media (prefers-reduced-motion:reduce){.yb${span}{animation:none}}</style>` +
      `<line x1="${x0}" y1="${y}" x2="${x1}" y2="${y}" stroke="${TODO}" stroke-width="1.5" stroke-dasharray="2 3"/>` +
      `<g class="yb${span}">${ballAt(x0, y, colour)}</g>`
    )
  }
  const xb = x0 + (x1 - x0) * Math.max(0, Math.min(1, f))
  return (
    (xb < x1 ? `<line x1="${xb.toFixed(1)}" y1="${y}" x2="${x1}" y2="${y}" stroke="${TODO}" stroke-width="1.5" stroke-dasharray="2 3"/>` : '') +
    `<path d="M${x0} ${y} Q${((x0 + xb) / 2).toFixed(1)} ${y + 3} ${xb.toFixed(1)} ${y}" fill="none" stroke="${colour}" stroke-width="2" stroke-linecap="round"/>` +
    ballAt(xb, y, colour)
  )
}

/** A worker's progress as a fraction, when it reported steps with a total. */
export function stepFraction(w: { done?: number; total?: number }): number | undefined {
  return w.total ? Math.max(0, Math.min(1, (w.done ?? 0) / w.total)) : undefined
}

// --- the band's crew strip ---------------------------------------------------

export const CAT_STEP = 26
export const STRIP_H = 24
export const OVERALL_W = 150

/**
 * The band's one picture of the crew: the working cats side by side (each its rung on
 * the ladder; a waiting one gets a red dot) and one yarn ball for the whole wave.
 */
export function crewStripSvg(cats: { role: string; isWorking: boolean; isWaiting: boolean }[], fraction: number | undefined, isAnyWaiting: boolean, maxCats = 8): string {
  const shown = cats.slice(0, maxCats)
  const more = cats.length - shown.length
  const catsW = shown.length * CAT_STEP + (more ? 22 : 0)
  const W = catsW + 6 + OVERALL_W
  const body =
    shown
      .map(
        (c, i) =>
          cat(i * CAT_STEP, 1, c.role, { isWorking: c.isWorking && !c.isWaiting, scale: 0.78 }) +
          (c.isWaiting ? `<circle cx="${i * CAT_STEP + 22}" cy="4" r="3" fill="${WAIT}"/>` : ''),
      )
      .join('') +
    (more ? `<text x="${shown.length * CAT_STEP + 2}" y="16" font-family="sans-serif" font-size="11" fill="${TODO}">+${more}</text>` : '') +
    yarnGroup(catsW + 6, STRIP_H / 2, OVERALL_W, fraction, isAnyWaiting ? 'waiting' : 'working')
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${STRIP_H}" width="${W}" height="${STRIP_H}">${CAT_CSS}${body}</svg>`
}

export function crewStripWidth(count: number, maxCats = 8): number {
  const shown = Math.min(count, maxCats)
  return shown * CAT_STEP + (count > maxCats ? 22 : 0) + 6 + OVERALL_W
}
