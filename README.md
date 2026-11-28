<div align="center">

# One Orange Cat

<img src="art/orange-cat-states.png" alt="One Orange Cat: all 19 states" width="760">

**One orange cat companion vibing with you side by side.**

A cozy chibi pixel-art cat in Anthropic orange, wearing a charcoal hoodie with a
glowing orange atom logo and cream headphones. It sits on Claude Code's prompt
and reacts in real time to what Claude is doing.

The anthropic-orange sibling of [Atomic Neon Cat](https://github.com/the-kringel/atomic-neon-cat)
(the Antigravity prompt-bar cat): same cat, same 19 animations, recoloured and wired
to Claude Code's own signals.

</div>

## Install

One Orange Cat is a Claude Code **mod** (a plugin with a function-hooks module).
In Claude Code:

```text
/plugin marketplace add the-kringel/one-orange-cat
/plugin install one-orange-cat@one-orange-cat
```

Then start a new session. Nothing else to set up: no Python, no settings edits,
no network access.

## Where the cat lives

| Surface | What you see |
| ------- | ------------ |
| **Claude desktop app** | The animated pixel cat in the band just above the message box, with its panel beside it (see below). |
| **Terminal, fullscreen layout** | A one-line cat face beside the prompt. |
| **Terminal, main screen** | A half-block pixel cat with a status word in the band above the prompt (a one-line face when the window is narrow). |

`/orange-cat` switches the view and remembers it across sessions:

| Command | |
| ------- | - |
| `/orange-cat on` | the pixel cat where the surface can draw it (default) |
| `/orange-cat line` | a one-line face band above the prompt, e.g. `=^･ω･^= thinking…` |
| `/orange-cat off` | hidden |
| `/orange-cat` | cycle through the three |

## The cat's 19 states

| State | What the cat does | When, in Claude Code |
| ----- | ----------------- | -------------------- |
| idle | Sits, breathes, blinks, glances around | Waiting for you |
| listening | Head tilt, sound waves | You are typing in the prompt box |
| thinking | Paw on chin; thought bubble with a spinning atom | A turn is running and Claude is thinking between tool calls |
| typing | Types on a laptop, code glyphs fly up | `Edit`, `Write`, `MultiEdit`, `NotebookEdit` |
| working | Laptop on lap, gears turning overhead | Any other tool (MCP tools and the rest) |
| exploring | Trots back and forth with a magnifying glass | `Read`, `Grep`, `Glob`, `WebFetch`, `WebSearch`, browser tools |
| running | Chases a laser dot | `Bash`, `PowerShell`, `Monitor` |
| delegating | Bats a yarn ball off-screen | `Agent` / `Task` subagents, workflows, other sessions |
| asking | Paw raised, head tilt, bouncing "?" | A permission prompt is waiting for you, or `AskUserQuestion` / `ExitPlanMode` |
| watching | Eyes follow a fluttering moth | The turn ended but background agents are still running |
| done | Hops for joy, a check mark draws itself | The turn finished |
| happy | Arms up, bouncing, floating hearts | You said thanks or praised it ("perfect!", "great job") |
| dance | One-leg dance, rainbow music notes | Something shipped: a successful `git commit`, `git push`, `gh pr create` / `merge`, release, package publish, or deploy (Vercel, Netlify, Firebase, Fly, Wrangler, kubectl, Terraform, ...), by Claude or a subagent. The panel cheers *committed!*, *PR opened!*, *deployed!* |
| sad | Ears drooped, a tear, its own rain cloud | You were hurtful ("useless", "you're terrible") |
| angry | Puffed fur, > < eyes, shaking, steam | You swore at it, shouted in caps, or vented ("still broken!") |
| error | Startled, then sad: hazard sign, sparks | The turn ended in an API error or a refusal |
| canceled | Knocks a mug off the table, looks smug | You interrupted the turn (Esc) |
| tired | Droopy slump, sweat drop, low battery | Context is being compacted, or the context window / a rate-limit window is nearly full |
| closed | Hood up, curled up asleep, Zzz | Out of quota: a rate limit stopped Claude, until the window resets |

Reactions (done, happy, sad, angry, error, canceled, dance) show for a few seconds,
then the cat settles back to idle. A mood read from your prompt flashes first, then
the work poses take over, and the turn ends with that mood instead of `done`. Every
pose stays at least 1.2 s, so quick tool steps don't flicker. A subagent's own tool
calls leave the cat delegating.

## The cat crew

Every subagent and side session your session starts becomes an orange cat, nested the
way they start each other: in the band above the prompt while they work, and in the
**Cat crew** pane beside the chat (it opens by itself when the first one starts;
`/cat-crew` shows or hides it).

![The cat crew: kitten, alley cat, mouser, house cat, top cat, professor, wizard, detective, scout, navigator and courier](docs/cat-lineup.svg)

Each worker's cat comes from the model and effort it runs on. The **model sets the
band**, **effort climbs within it**, so every Opus rung sits above every Sonnet rung, with
one shared step where they overlap. Four cats go by job instead.

| | Rung | Cat | Runs on | Up to |
|:---:|:---:|---|---|---|
| <img src="docs/roles/kitten.svg" width="48" alt="Kitten"> | 1 | **Kitten** | Haiku | batting a ball of yarn |
| <img src="docs/roles/alley.svg" width="48" alt="Alley cat"> | 2 | **Alley cat** | Sonnet, low or medium effort | chasing a mouse, bandana on |
| <img src="docs/roles/mouser.svg" width="48" alt="Mouser"> | 3 | **Mouser** | Sonnet at high effort or more, or Opus at low effort | a fresh fish in its mouth |
| <img src="docs/roles/housecat.svg" width="48" alt="House cat"> | 4 | **House cat** | Opus, medium effort | typing on a little laptop |
| <img src="docs/roles/topcat.svg" width="48" alt="Top cat"> | 5 | **Top cat** | Opus, high effort | top hat and bow tie |
| <img src="docs/roles/professor.svg" width="48" alt="Professor"> | 6 | **Professor** | Opus, xhigh or max effort | round glasses, reading a book |
| <img src="docs/roles/wizard.svg" width="48" alt="Wizard"> | 7 | **Wizard** | Fable | a starry hat, sparkles |
| <img src="docs/roles/detective.svg" width="48" alt="Detective"> | job | **Detective** | testers and reviewers | sweeping a magnifying glass |
| <img src="docs/roles/scout.svg" width="48" alt="Scout"> | job | **Scout** | Explore agents | binoculars round the neck |
| <img src="docs/roles/navigator.svg" width="48" alt="Navigator"> | job | **Navigator** | Plan agents | captain's hat and a map |
| <img src="docs/roles/courier.svg" width="48" alt="Courier"> | job | **Courier** | any other model | carrying a parcel |

**In the band** above the prompt, the crew at a glance: the cats at work now, side by
side (a red dot on one that waits for you), one **ball of yarn** for the whole wave of
work, and a line like `3 cats at work · 2/5 done · 1 waiting for you`. A wave is every
worker that has been at work since the crew was last quiet; each counts once it finishes,
and by its reported steps (savvy-flow's `step`) while it runs. While nobody has finished
or counts steps, the ball rolls to and fro. With nobody at work, the band is just as tall
as the cat.

**In the pane**, the whole tree, each worker with **its own ball of yarn**: moved along
by the steps it reports (`2/5 tests`), rolling to and fro when its end is unknown,
wound all the way out when it is done, red when it waits for you. Beside it: model and
effort, what it is doing right now, context, cost as `/cost` counts it (an estimate), time,
and a side session's branch and pull request. Click a title to open a subagent's
transcript or switch to a side session. A side session waiting for you raises a hand
and sends one notification.

Side sessions (desktop app) are found through the app's linked-session list; what only a
side session knows (that it waits for you, its cost, its own subagents) it tells its
parent through a small status file under `~/.claude/one-orange-cat/crew-sessions/`, so
install the mod where those sessions run too.

The cat crew is ported from [site-crew](https://github.com/the-kringel/Site-crew), with
cats for crabs. If site-crew is installed as well, the cat crew pane stays shut unless
you ask for it with `/cat-crew`, so you don't get two panels; most people keep one of the
two. The plugin option `crewPane` (`yes` / `no`) turns the automatic opening off.

## How it works

- `hooks/register.tsx` is the hooks module. It listens to `prompt.change`,
  `prompt.submit`, `turn.start`, `tool.call`, `turn.complete`, `session.compact`
  and the classic `Notification` (permission prompts) and `StopFailure`
  (rate limits) events, reads `$.session.usage()` for context and rate-limit
  windows, and keeps the pose in session state.
- `hooks/crew.tsx` keeps the cat crew (subagents from `$.agent.list()` and
  `agent.spawn`, side sessions from the app's `list_sessions`, status files between
  sessions) and draws its pane; `hooks/cat-art.mjs` draws the cats
  (`node docs/gen-cat-lineup.mjs` rebuilds the line-up and badges). The crew records
  each subagent's step reports from `tool.call`; the band reads the crew every 2 s; `$.session.usage()` drives the sleepy and out-of-quota poses.
- It draws the cat in the `AbovePrompt` band: on the desktop as an `Svg`, in the
  terminal as half-block `Raster` cells or a one-line face. In the terminal's
  fullscreen layout the face sits in the `BesidePrompt` slot instead, drawn by
  `hooks/cat.tsx`, a small surface module that also turns a click into a dance.
- `/orange-cat debug` prints what the drawing hooks have seen.
- Each state is one self-animating SVG (`hooks/sprites/*.ts`): the loop frames as
  pixel runs, flipped by a CSS animation, so the desktop animates the cat with no
  timer in the mod. It honours "reduce motion".
- It reads your prompt only to pick a mood, in memory; nothing is stored or sent
  anywhere.

## Rebuilding the art

Authoring needs Python 3 with Pillow and numpy (nothing here ships at runtime).

```bash
python3 tools/render_orange_cat.py --preview art/orange-cat-states.png   # 19 sheets -> art/sheets
python3 tools/encode_sprites.py                                          # sheets -> hooks/sprites
```

`render_orange_cat.py` is a fork of Atomic Neon Cat's hoodie-cat renderer with an
orange palette: cyan fur becomes Claude orange tabby, the navy hoodie warm charcoal,
the lavender headphones cream, and the neon props glow orange. The poses are cut
from the Gemini-drawn sheets in `art/source/`.

Check the mod with `claude plugin validate .` and `npx -p typescript tsc -p .`
(the engine lays its types in `.claude-plugin/types/` when it loads the mod).

## Credits

- The cat crew: ported from [site-crew](https://github.com/the-kringel/Site-crew) (MIT).
- Cat design and animations: [Atomic Neon Cat](https://github.com/the-kringel/atomic-neon-cat),
  itself a fork of [Atom](https://github.com/Arnav8452/atom) by Arnav8452 (MIT).
- MIT licensed; see [LICENSE](LICENSE).

Claude and Anthropic are trademarks of Anthropic. This is a fan-made companion, not an
official Anthropic product.
