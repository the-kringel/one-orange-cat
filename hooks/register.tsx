// One Orange Cat: an orange pixel cat that sits on Claude Code's prompt and
// reacts to what Claude is doing. The anthropic-orange sibling of Atomic Neon
// Cat (github.com/the-kringel/atomic-neon-cat).
//
// The hooks below turn Claude Code's signals into one of 19 states; a small
// surface module (./cat.tsx) draws it. On the desktop app's Code tab the cat
// stands on the message box's top edge as a self-animating SVG; in the
// terminal it is a one-line band above the prompt (or a half-block pixel cat
// in the fullscreen layout).

import { atom, read, update } from 'claude-code'
import type { Elements, EngineInterface, Register } from 'claude-code'

import type { CatView, CrewCat, Panel, Worker } from '../types'
import { STRIP_H, crewStripSvg, crewStripWidth, shipped, stepFraction } from './panel'
import { crewSessionStart, crewToolCall, crewTurnComplete, crewTurnStart, isLive, registerCrew, roleOf } from './crew'
import { SPRITE_SVG, TERM_CELLS, TERM_COLUMNS, TERM_ROWS } from './sprites'
import { BUSY, FACE, LABEL, classifyTool, detectMood } from './states'
import type { CatState, Mood } from './states'

type $ = EngineInterface

const COMMAND = 'orange-cat'
const STORE_VIEW = 'view'

const shown = atom({ plugin: 'one-orange-cat', key: 'shown' } as const, 'idle' as CatState)
const view = atom({ plugin: 'one-orange-cat', key: 'view' } as const, 'on' as CatView)
// The tag declines what an earlier version stored under this key (it outlives a reload).
const panel = atom({ plugin: 'one-orange-cat', key: 'panel' } as const, { cats: [], waveDone: 0, waveTotal: 0 } as Panel, {
  shape: 'panel-2',
})
/** The cat crew's workers (crew.tsx keeps them; the band reads them). */
const crewAtom = atom({ plugin: 'one-orange-cat', key: 'crew' } as const, [] as Worker[])
/** The site-crew mod's tree of subagents and side sessions, when it is installed. */

const ORANGE = '#d97757'
/** How long the cat dances for a commit, push, PR or deploy. */
const CHEER_MS = 5200

/** A new pose stays at least this long, so quick tool steps don't flicker. */
const DWELL_MS = 1200
const TICK_MS = 250
/** How long a reaction shows before the cat settles back. */
const HOLD_MS: Partial<Record<CatState, number>> = {
  done: 5000,
  happy: 6000,
  sad: 7000,
  angry: 7000,
  error: 8000,
  canceled: 6000,
  dance: 4200,
}
/** A mood read from the prompt shows this long before the work poses take over. */
const MOOD_FLASH_MS = 2400
/** Typing in the prompt box keeps the cat listening this long after the last key. */
const LISTEN_MS = 6000
/** Context or a rate-limit window this full makes the idle cat sleepy. */
const SLEEPY_CONTEXT_PERCENT = 85
const SLEEPY_RATE_PERCENT = 90

// --- what the cat knows (module state; a reload starts it over) --------------

let turnRunning = false
let thinking: CatState = 'thinking'
const tools = new Map<string, CatState>() // the main loop's running tool calls
let awaitingOk = false // a permission prompt is up
let reaction: { state: CatState; until: number } | null = null
let mood: Mood | null = null
let listenUntil = 0
let compacting = false
let quota = false
let quotaUntil = 0
let sleepy = false
let watching = false
let cheer: { text: string; until: number } | null = null
/** The current wave of work: every worker that has been live since the crew was last quiet. */
const wave = new Set<string>()
let crewCats: CrewCat[] = []
let waveDone = 0
let waveFraction: number | undefined
let lastPanel = ''

// What the drawing hooks have seen, for `/orange-cat debug`.
const diag = {
  beside: 0,
  besideAt: 0,
  besideProps: '',
  above: 0,
  aboveSurface: '',
  clientHello: '',
  clicks: 0,
}

let lastShown: CatState = 'idle'
let lastChange = 0

const now = () => Date.now()

/** The pose the cat should take now, before the dwell is applied. */
function target(t: number): CatState {
  if (quota && (quotaUntil === 0 || t < quotaUntil)) return 'closed'
  if (reaction && t < reaction.until) return reaction.state
  if (compacting) return 'tired'
  if (turnRunning) {
    if (awaitingOk) return 'asking'
    const running = [...tools.values()]
    if (running.includes('asking')) return 'asking'
    const last = running[running.length - 1]
    if (last) return last
    return thinking
  }
  if (awaitingOk) return 'asking'
  if (t < listenUntil) return 'listening'
  if (watching) return 'watching'
  return sleepy ? 'tired' : 'idle'
}

function react(state: CatState, ms = HOLD_MS[state] ?? 5000): void {
  reaction = { state, until: now() + ms }
}

/** Publish the pose if it changed and the last one has had its dwell. */
async function publish($: $, force = false): Promise<void> {
  const t = now()
  const next = target(t)
  if (next === lastShown) return
  if (!force && t - lastChange < DWELL_MS) return // the tick tries again
  lastShown = next
  lastChange = t
  await update($, shown, () => next)
}

async function refreshUsage($: $): Promise<void> {
  try {
    const usage = await $.session.usage()
    const windows = usage.rateLimits ?? []
    const over = windows.filter(w => w.percentUsed >= 100)
    quota = over.length > 0
    quotaUntil = over.reduce((latest, w) => {
      const at = w.resetsAt ? Date.parse(w.resetsAt) : 0
      return Number.isFinite(at) ? Math.max(latest, at) : latest
    }, 0)
    const context = usage.context?.percent ?? 0
    sleepy =
      context >= SLEEPY_CONTEXT_PERCENT || windows.some(w => w.percentUsed >= SLEEPY_RATE_PERCENT)
  } catch {
    // usage is a nicety: a host that can't say leaves the cat as it is
  }
}

/**
 * The band's view of the crew: the cats at work now, and how far the current wave has
 * got. A wave is every worker that has been live since the crew was last quiet; each
 * counts as 1 once finished and by its reported steps while it runs.
 */
async function refreshAgents($: $): Promise<void> {
  try {
    const crew = await read($, crewAtom)
    const live = crew.filter(w => isLive(w) || w.isWaitingForYou)
    watching = live.length > 0
    if (!live.length) {
      wave.clear()
      crewCats = []
      waveDone = 0
      waveFraction = undefined
      return
    }
    for (const w of live) wave.add(w.id)
    const byId = new Map(crew.map(w => [w.id, w]))
    let sum = 0
    let known = false
    waveDone = 0
    for (const id of wave) {
      const w = byId.get(id)
      if (!w || w.status === 'done' || w.status === 'failed') {
        waveDone += 1
        sum += 1
        known = true
        continue
      }
      const f = stepFraction(w)
      if (f !== undefined) {
        sum += f
        known = true
      }
    }
    // Nobody finished and nobody counts steps yet: the ball rolls, its end unknown.
    waveFraction = known ? sum / wave.size : undefined
    crewCats = live.map(w => ({
      id: w.id,
      role: roleOf(w),
      isWorking: w.status === 'running',
      isWaiting: !!w.isWaitingForYou,
    }))
  } catch {
    watching = false
    crewCats = []
  }
}

/** Publish the panel when what it shows changed. */
async function publishPanel($: $): Promise<void> {
  const t = now()
  const next: Panel = {
    cats: crewCats,
    waveDone,
    waveTotal: crewCats.length ? wave.size : 0,
    fraction: waveFraction,
    cheer: cheer && t < cheer.until ? cheer.text : undefined,
  }
  const key = JSON.stringify(next)
  if (key === lastPanel) return
  lastPanel = key
  await update($, panel, () => next)
}

async function refreshAll($: $): Promise<void> {
  await refreshAgents($)
  await refreshUsage($)
  await publishPanel($)
  await publish($)
}

/** "3 cats at work · 2/5 done · 1 waiting for you". */
function crewLine(p: Panel): string {
  const waiting = p.cats.filter(c => c.isWaiting).length
  const n = p.cats.length
  return [
    `${n} ${n === 1 ? 'cat' : 'cats'} at work`,
    p.waveTotal > 1 || p.waveDone ? `${p.waveDone}/${p.waveTotal} done` : '',
    waiting ? `${waiting} waiting for you` : '',
  ]
    .filter(Boolean)
    .join(' · ')
}

/** A commit, push, PR or deploy landed: the cat dances and cheers. */
async function celebrate($: $, text: string): Promise<void> {
  if (quota) return
  cheer = { text, until: now() + CHEER_MS }
  react('dance', CHEER_MS)
  await publishPanel($)
  await publish($, true)
}

/** A click or a pet makes a calm cat dance. */
async function pet($: $): Promise<void> {
  diag.clicks += 1
  const current = target(now())
  if (!BUSY.has(current) && current !== 'closed') {
    react('dance')
    await publish($, true)
  }
}

export const register: Register = (on, options) => {
  // The cat crew: subagents and side sessions as orange cats, in a pane of their own.
  registerCrew(on, options)

  // --- session ---------------------------------------------------------------

  on('session.start', async ($, e, next) => {
    await $.command.register({
      name: COMMAND,
      description: 'One Orange Cat: show, hide or switch the cat (on, line, off)',
      argumentHint: '[on|line|off]',
    })
    try {
      const saved = await $.store.get(STORE_VIEW)
      if (saved === 'on' || saved === 'line' || saved === 'off') {
        await update($, view, () => saved)
      }
    } catch {
      // first run: keep the default view
    }
    await refreshUsage($)
    lastShown = 'idle'
    lastChange = 0
    await update($, shown, () => 'idle')
    $.clock.every(TICK_MS, () => void publish($))
    $.clock.every(2000, () => void refreshAll($))
    void refreshAll($)
    return crewSessionStart($, e, next)
  })

  on('command.run', { command: COMMAND }, async ($, e) => {
    const arg = e.args.trim().toLowerCase()
    if (arg === 'debug') {
      const t = now()
      return {
        text: [
          `One Orange Cat: showing ${lastShown} (target ${target(t)}), view ${await read($, view)}`,
          `BesidePrompt drawn ${diag.beside}x${diag.besideAt ? `, last ${Math.round((t - diag.besideAt) / 1000)}s ago` : ''} ${diag.besideProps}`,
          `AbovePrompt drawn ${diag.above}x on ${diag.aboveSurface || '-'}`,
          `client module: ${diag.clientHello || 'never mounted'}; clicks ${diag.clicks}`,
        ].join(' · '),
      }
    }
    const current = await read($, view)
    const order: CatView[] = ['on', 'line', 'off']
    const picked: CatView =
      arg === 'on' || arg === 'line' || arg === 'off'
        ? arg
        : (order[(order.indexOf(current) + 1) % order.length] ?? 'on')
    await update($, view, () => picked)
    try {
      await $.store.set(STORE_VIEW, picked)
    } catch {
      // not kept across sessions; it still applies to this one
    }
    const words: Record<CatView, string> = {
      on: 'The orange cat is on the prompt.',
      line: 'The orange cat is a one-line band above the prompt.',
      off: 'The orange cat is hidden. /orange-cat on brings it back.',
    }
    return { text: words[picked] }
  })

  // --- the person ------------------------------------------------------------

  on('prompt.change', async ($, e, next) => {
    if (!turnRunning) {
      listenUntil = e.text.trim() ? now() + LISTEN_MS : 0
      void publish($)
    }
    return next(e)
  })

  on('prompt.submit', async ($, e, next) => {
    listenUntil = 0
    watching = false
    reaction = null
    mood = detectMood(e.text)
    if (mood) react(mood, MOOD_FLASH_MS)
    thinking = 'thinking'
    void publish($, true)
    return next(e)
  })

  // --- the turn --------------------------------------------------------------

  on('turn.start', async ($, e, next) => {
    if (!e.agentId) {
      turnRunning = true
      thinking = 'thinking'
      tools.clear()
      awaitingOk = false
      void publish($)
    }
    return crewTurnStart($, e, next)
  })

  on('tool.call', async ($, e, next) => {
    const input = e as unknown as Record<string, unknown>
    const cheers = shipped(e.tool, input)
    if (e.agentId) {
      // A subagent's own tool calls leave the cat delegating (the crew tracks them).
      const ran = await crewToolCall($, e, next)
      if (cheers && 'result' in ran && ran.result !== undefined && !ran.isError) void celebrate($, cheers)
      return ran
    }
    const id = e.tool_use_id
    const state = classifyTool(e.tool)
    tools.set(id, state)
    awaitingOk = false
    void publish($)
    try {
      const ran = await crewToolCall($, e, next)
      if (cheers && 'result' in ran && ran.result !== undefined && !ran.isError) void celebrate($, cheers)
      return ran
    } finally {
      tools.delete(id)
      awaitingOk = false
      void publish($)
    }
  })

  on('classic.Notification', async ($, e, next) => {
    if (e.notification_type === 'permission_prompt') {
      awaitingOk = true
      void publish($, true)
    }
    return next(e)
  })

  on('classic.StopFailure', async ($, e, next) => {
    if (e.error === 'rate_limit') {
      quota = true
      quotaUntil = 0
      await refreshUsage($)
      quota = true
    } else {
      react('error')
    }
    void publish($, true)
    return next(e)
  })

  on('session.compact', async ($, e, next) => {
    compacting = true
    void publish($, true)
    try {
      return await next(e)
    } finally {
      compacting = false
      await refreshUsage($)
      void publish($)
    }
  })

  on('turn.complete', async ($, e, next) => {
    if (e.agentId) return crewTurnComplete($, e, next)
    turnRunning = false
    tools.clear()
    awaitingOk = false
    await refreshUsage($)
    await refreshAgents($)
    if (e.reason === 'aborted' || e.isAborted) react('canceled')
    else if (e.reason === 'error' || e.reason === 'refusal') react('error')
    else if (mood) react(mood)
    else react('done')
    mood = null
    void publish($, true)
    return crewTurnComplete($, e, next)
  })

  // --- the cat itself: a click makes it dance --------------------------------

  on('ui.message', async ($, e, next) => {
    const data = e.data as { type?: string; elements?: string[]; surface?: string } | null
    if (data && typeof data === 'object' && data.type === 'hello') {
      diag.clientHello = `${e.surface}, elements ${(data.elements ?? []).join(' ')}`
      return {}
    }
    if (data && typeof data === 'object' && data.type === 'pet') {
      await pet($)
      return {}
    }
    return next(e)
  })

  // --- drawing -----------------------------------------------------------------

  // Desktop Code tab and the terminal's fullscreen layout: the cat stands on the
  // message box's top edge, floating over the transcript.
  on('ui.render', { component: 'BesidePrompt' }, async ($, e, next) => {
    diag.beside += 1
    diag.besideAt = now()
    diag.besideProps = `(${e.surface}: maxColumns ${e.props.maxColumns}, floatRows ${e.props.floatRows}, floatColumns ${e.props.floatColumns})`
    if ((await read($, view)) !== 'on') return next(e)
    // The desktop's surface modules can't draw Svg, so there the band draws the cat.
    if (e.surface !== 'terminal') return next(e)
    const state = await read($, shown)
    const { Box, Client } = $.ui.resolve(e) as Elements['terminal']
    const props = { kind: 'face', state, label: LABEL[state], face: FACE[state] }
    return (
      <Box position="absolute" anchor="above" right={2}>
        <Client key="cat" module="./cat.tsx" props={props} />
      </Box>
    )
  })

  // The band above the prompt: the cat and its panel. On the desktop the cat
  // is the animated SVG; in the terminal a half-block pixel cat, or one line
  // (`line` view, a narrow window, or the fullscreen layout's face beside the prompt).
  on('ui.render', { component: 'AbovePrompt' }, async ($, e, next) => {
    diag.above += 1
    diag.aboveSurface = e.surface
    const mode = await read($, view)
    if (mode === 'off') return next(e)
    const state = await read($, shown)
    const info = await read($, panel)
    const t = now()
    const label = state === 'dance' && info.cheer ? info.cheer : LABEL[state]
    const { Box, Text } = $.ui.resolve(e)

    // The crew at a glance: the working cats and one yarn ball for the whole wave.
    // Each worker's own details and yarn are in the Cat crew pane (/cat-crew).
    const { Svg } = $.ui.resolve(e) as Partial<Elements['desktop']>
    const crewStrip =
      info.cats.length === 0 ? null : Svg ? (
        <Svg
          source={crewStripSvg(info.cats, info.fraction, info.cats.some(c => c.isWaiting))}
          alt={crewLine(info)}
          width={crewStripWidth(info.cats.length)}
          height={STRIP_H}
        />
      ) : (
        <Text>
          <Text color={ORANGE}>{'━'.repeat(Math.round((info.fraction ?? 0) * 12))}</Text>
          🧶
          <Text dimColor>{'┄'.repeat(12 - Math.round((info.fraction ?? 0) * 12))}</Text>
        </Text>
      )
    const panelRows = (
      <Box flexDirection="column" gap={0}>
        <Text color={ORANGE} bold>
          {label}
        </Text>
        {crewStrip}
        {info.cats.length > 0 ? <Text dimColor>{crewLine(info)}</Text> : null}
      </Box>
    )

    if (mode === 'on' && e.surface === 'desktop') {
      const { Svg } = $.ui.resolve(e) as Elements['desktop']
      return (
        <Box flexDirection="row" alignItems="flex-end" gap={1}>
          <Svg source={SPRITE_SVG[state]} alt={`Orange cat: ${label}`} width={120} height={96} />
          {panelRows}
        </Box>
      )
    }
    const besideLive = diag.besideAt > 0
    if (
      mode === 'on' &&
      e.surface === 'terminal' &&
      !(besideLive && e.viewport?.isFullscreen) &&
      e.props.bodyColumns >= TERM_COLUMNS + 50
    ) {
      const { Raster } = $.ui.resolve(e) as Elements['terminal']
      return (
        <Box flexDirection="row" gap={2} alignItems="flex-end">
          <Raster key="cat" columns={TERM_COLUMNS} rows={TERM_ROWS} cells={TERM_CELLS[state]} />
          {panelRows}
        </Box>
      )
    }
    const compact = info.cats.length ? `🧶${info.cats.length}` : ''
    return (
      <Box>
        <Text color={ORANGE}>{FACE[state]}</Text>
        <Text dimColor>
          {' '}
          {label}
          {compact ? ` · ${compact}` : ''}
        </Text>
      </Box>
    )
  })
}
