/** Which of the cat's 19 states is on screen. */
export type CatState =
  | 'idle' | 'listening' | 'thinking' | 'typing' | 'working' | 'exploring' | 'running'
  | 'delegating' | 'asking' | 'watching' | 'done' | 'happy' | 'dance' | 'sad' | 'angry'
  | 'error' | 'canceled' | 'tired' | 'closed'

/** How the cat is shown: on (the pixel cat where the surface can draw it), a one-line band, or hidden. */
export type CatView = 'on' | 'line' | 'off'

/** One working cat in the band: its rung on the ladder and whether it waits for you. */
export type CrewCat = { id: string; role: string; isWorking: boolean; isWaiting: boolean }

/** What the panel beside the cat shows. */
export type Panel = {
  /** The cats at work now. */
  cats: CrewCat[]
  /** The current wave: how many of its workers have finished, of how many. */
  waveDone: number
  waveTotal: number
  /** How far the wave has got, 0 to 1; absent while nobody has finished or counts steps. */
  fraction?: number
  /** "committed!", "PR opened!": what the dancing cat is cheering. */
  cheer?: string
}

/** running: working; waiting: paused on its own helpers (or a teammate between turns); done; failed. */
export type WorkerStatus = 'running' | 'waiting' | 'done' | 'failed'

/** One subagent or side session at work, wherever it sits in the tree (the cat crew, ported from site-crew). */
export type Worker = {
  /** A subagent's engine id; a side session's app id (`local_…`); a side session's own subagent as `<session id>/<agent id>`. */
  id: string
  kind: 'agent' | 'session'
  /** '' when this session started it; otherwise the id of the worker that did. */
  parent: string
  title: string
  /** The agent type (`general-purpose`, `Explore`, ...), or `session`. */
  type: string
  model?: string
  /** The effort it runs at, as the engine or the app reports it. */
  effort?: string
  status: WorkerStatus
  /** A side session waits for the person: a permission dialog or a question. */
  isWaitingForYou?: boolean
  waitReason?: string
  startedAt: number
  endedAt?: number
  /** Tokens in its context now. */
  tokens: number
  contextWindow?: number
  /** Its last token readings, oldest first (the engine keeps 16, about 5 s apart). */
  samples?: number[]
  /** Dollars as `/cost` counts them (an estimate, not a bill). */
  costUsd?: number
  /** What it is doing: the engine's progress summary, else its last tool call. */
  activity?: string
  /** Steps it reported (savvy-flow's `step`): done of total, and what it is on. */
  done?: number
  total?: number
  note?: string
  branch?: string
  /** A side session's pull request, as `#12 open`. */
  pr?: string
  /** Opens a side session in the app. */
  link?: string
}

/** The cat crew pane. */
export type CrewPanel = {
  /** The pane is wanted: opened and not closed by the person since. */
  isOpen: boolean
  isCompact: boolean
  isDoneCollapsed: boolean
  /** The pane already opened by itself once in this session. */
  hasAutoOpened: boolean
}

declare module 'claude-code' {
  interface PluginState {
    'one-orange-cat': {
      shown: CatState
      view: CatView
      panel: Shaped<Panel>
      crew: Worker[]
      crewPanel: CrewPanel
      crewNow: number
    }
    /** site-crew's own crew, read only to tell whether that mod is loaded too. */
    'site-crew': { crew: Worker[] }
  }
}
