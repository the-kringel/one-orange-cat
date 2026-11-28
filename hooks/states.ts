// The cat's 19 states and how Claude Code's signals map onto them.
// Ported from Atomic Neon Cat's atom_hook.py (github.com/the-kringel/atomic-neon-cat, MIT).

export const STATES = [
  'idle', 'listening', 'thinking', 'typing', 'working', 'exploring', 'running',
  'delegating', 'asking', 'watching', 'done', 'happy', 'dance', 'sad', 'angry',
  'error', 'canceled', 'tired', 'closed',
] as const

export type CatState = (typeof STATES)[number]
export type Mood = 'happy' | 'sad' | 'angry'

/** States that mean "the agent is busy": the cat does not dance over them. */
export const BUSY: ReadonlySet<CatState> = new Set<CatState>([
  'thinking', 'typing', 'working', 'exploring', 'running', 'delegating', 'asking',
])

/** Short words for each state: the terminal band and the screen-reader text. */
export const LABEL: Record<CatState, string> = {
  idle: 'ready',
  listening: 'listening…',
  thinking: 'thinking…',
  typing: 'writing code…',
  working: 'working…',
  exploring: 'looking around…',
  running: 'running a command…',
  delegating: 'delegating…',
  asking: 'needs your OK',
  watching: 'keeping watch…',
  done: 'purrfect!',
  happy: 'happy purrs',
  dance: 'dancing!',
  sad: 'sad kitty',
  angry: 'grumpy',
  error: 'hit an error',
  canceled: 'stopped',
  tired: 'getting sleepy…',
  closed: 'out of quota · catnap zzz',
}

/** A one-line cat face for the terminal band. */
export const FACE: Record<CatState, string> = {
  idle: '=^･ω･^=',
  listening: '=^･ω･^= ♪',
  thinking: '=^･ｪ･^= ?',
  typing: '=^-ω-^= ⌨',
  working: '=^･ω･^= ⚙',
  exploring: '=^･ω･^= 🔍',
  running: '=^>ω<^= »',
  delegating: '=^･ω･^= 🧶',
  asking: '=^ºωº^= ?',
  watching: '=^ºωº^= 🦋',
  done: '=^˘ω˘^= ✓',
  happy: '=^˘ω˘^= ♥',
  dance: '♪ =^˘ω˘^= ♪',
  sad: '=^╥ω╥^=',
  angry: '=^`ω´^= 💢',
  error: '=^×ω×^= ⚠',
  canceled: '=^¬ω¬^= ☕',
  tired: '=^-ω-^= ‥',
  closed: '=^-ω-^= zzz',
}

// --- tools -------------------------------------------------------------------

const EDIT_TOOLS = /^(Edit|MultiEdit|Write|NotebookEdit)$|write|edit|replace|create_file|apply_patch|apply_diff/i
const RUN_TOOLS = /^(Bash|PowerShell|BashOutput|KillShell|KillBash|Monitor)$|bash|shell|terminal|run_command|exec\b/i
const DELEGATE_TOOLS = /^(Agent|Task|Workflow|SendMessage|TeamCreate)$|subagent|start_session|workflow/i
const ASK_TOOLS = /^(AskUserQuestion|ExitPlanMode)$|ask_question/i
const EXPLORE_TOOLS =
  /^(Read|Grep|Glob|LS|WebFetch|WebSearch|ToolSearch|ListMcpResourcesTool|ReadMcpResourceTool)$|read|view|grep|find|search|list|browser|navigate|screenshot|get_page|fetch/i

/** Which state a tool call puts the cat in. */
export function classifyTool(tool: string): CatState {
  if (ASK_TOOLS.test(tool)) return 'asking'
  if (DELEGATE_TOOLS.test(tool)) return 'delegating'
  if (EDIT_TOOLS.test(tool)) return 'typing'
  if (RUN_TOOLS.test(tool)) return 'running'
  if (EXPLORE_TOOLS.test(tool)) return 'exploring'
  return 'working'
}

// --- the person's tone -------------------------------------------------------

// Insults aimed at the agent (avoids dev terms like "garbage collector" or "worst-case").
const SAD_RE = new RegExp(
  String.raw`(?:\b(stupid(?:er|est)?(?!-simple)|dumb(?:er|est)?(?!\s+terminal)|useless|worthless|hopeless|` +
    String.raw`incompetent|clueless|idiot(?:ic)?|moron(?:ic)?|imbecile|loser|clown|pathetic|` +
    String.raw`brain\s*dead|disappoint(?:ing|ed)|hate\s+(?:u|you)|bad\s+(?:ai|bot|agent|cat|kitty)|` +
    String.raw`(?:u|you)\s+suck)\b` +
    String.raw`|\b(?:you(?:'re|\s+are)|u(?:'re|\s+r)?|this\s+(?:is|code\s+is)|that(?:'s|\s+is))\s+` +
    String.raw`(?:so\s+|complete\s+|total\s+|pure\s+|utter\s+)?(?:trash|garbage|rubbish|the\s+worst|` +
    String.raw`horrible|terrible|awful)\b)`,
  'i',
)

// Profanity, abuse, hostility and repeated frustration.
const ANGRY_RE = new RegExp(
  String.raw`(?:\b(wtf|wth|fu+ck+\w*|fck+\w*|fuk+(?:ing|er|ed|off)?|m(?:other)?f+u+c*k\w*|mofo\w*|` +
    String.raw`sh[i1]+t+\w*|bullsh[i1]+t+\w*|b[i1]tch\w*|bastard\w*|cunt\w*|` +
    String.raw`d[i1]ck(?:head|wad|face)\w*|d[i1]psh[i1]t\w*|dumbass\w*|jackass\w*|smartass\w*|` +
    String.raw`ass(?:hole|hat|wipe|clown)\w*|prick|wanker\w*|twat\w*|douche(?:bag)?\w*|` +
    String.raw`crap+(?:y)?|ffs|goddamn\w*|damn(?:\s+(?:it|u|you))?|bloody\s+hell|` +
    String.raw`for\s+(?:god'?s|fuck'?s|fuk'?s|chr[i1]st'?s)\s+sake|` +
    String.raw`(?:what|why)\s+the\s+(?:hell|heck|fu+ck+)|` +
    String.raw`shut\s+(?:the\s+(?:fu+ck+|fck|hell)\s+|your\s+mouth|it\s+)?up|stfu|gtfo|piss\s+off|` +
    String.raw`(?:screw|damn)\s+(?:u|you|this)|go\s+to\s+hell|drop\s+dead|get\s+lost|` +
    String.raw`piece\s+of\s+(?:sh[i1]+t+|crap|trash|garbage)|` +
    String.raw`are\s+you\s+(?:kidding(?:\s+me)?|serious|insane|crazy)|` +
    String.raw`still\s+(?:broken|not\s+working|failing)|broken\s+again|nothing\s+works|ugh+|argh+)\b` +
    String.raw`|(?<!\w)(?:f[*_]{1,3}c?k\w*|sh[*_]{1,2}t\w*|a(?:\$\$|\*\*)[-\s]?hole\w*|b[*_]tch\w*)(?!\w))`,
  'i',
)

// Thanks-style phrases count anywhere (unless negated); bare adjectives only
// when the whole message is a short reaction ("perfect!"), because "make the
// landing page look amazing" is a task, not a compliment.
const THANKS_RE =
  /\b(thanks|thank\s+you|thx|ty|great\s+(job|work)|nice\s+(job|work|one)|good\s+(job|bot|cat|kitty)|well\s+done|love\s+(it|this|you)|you\s+rock|purrfect)\b/i
const PRAISE_RE = /\b(awesome|amazing|perfect|brilliant|excellent|nice|great|beautiful|cute)\b/i
const NEG_PRAISE_RE =
  /\b(no\s+thanks|thanks\s+for\s+nothing|not\s+(?:great|nice|good|awesome|amazing|perfect|helpful))\b/i
const PRAISE_MAX_WORDS = 4

const CODE_RE = /```[\s\S]*?```|`[^`\n]*`/g
const URL_RE = /https?:\/\/\S+/gi
const PATH_RE = /(?:^|\s)(?:~?\/|\.\.?\/)[A-Za-z0-9._/@-]+/g
const SQL_VERBS = new Set(['SELECT', 'INSERT', 'UPDATE', 'DELETE', 'CREATE', 'ALTER', 'DROP', 'WITH'])
const NON_SHOUT_TOKEN_RE = /[_=/\\<>{}[\]\d]|::/

function isShouting(text: string): boolean {
  const tokens = text.split(/\s+/).filter(Boolean)
  if (tokens.length === 0) return false
  const first = (tokens[0] ?? '').replace(/^[().,;:!?"']+|[().,;:!?"']+$/g, '').toUpperCase()
  if (SQL_VERBS.has(first)) return false
  const words = tokens.filter(t => !NON_SHOUT_TOKEN_RE.test(t) && /[A-Za-z]/.test(t))
  if (words.length < 3) return false
  const letters = words.join('').replace(/[^A-Za-z]/g, '')
  const upper = letters.replace(/[^A-Z]/g, '').length
  return letters.length >= 12 && upper / letters.length > 0.8
}

/** How the person's prompt sounds: angry, sad (hurtful), happy (praise), or nothing. */
export function detectMood(raw: string): Mood | null {
  const text = (raw || '').replace(CODE_RE, ' ').replace(URL_RE, ' ').replace(PATH_RE, ' ').trim()
  if (!text) return null
  if (ANGRY_RE.test(text) || isShouting(text)) return 'angry'
  if (SAD_RE.test(text)) return 'sad'
  if (
    !NEG_PRAISE_RE.test(text) &&
    (THANKS_RE.test(text) || (text.split(/\s+/).length <= PRAISE_MAX_WORDS && PRAISE_RE.test(text)))
  ) {
    return 'happy'
  }
  return null
}
