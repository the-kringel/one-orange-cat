// The cat crew: every subagent and side session as a small orange pixel cat, dressed
// for its rung on the ladder. Shared by the mod (hooks/crew.tsx) and the line-up
// generator (docs/gen-cat-lineup.mjs). Pure: no imports, no I/O.
//
// The drawing scheme (a 30x28 grid filled by `stamp`, props in named groups animated
// by CSS) follows site-crew's crew-art (github.com/the-kringel/Site-crew, MIT).

export const ORANGE = '#D97757'
export const INK = '#1F1E1D'
export const CAT_BOX = 30

// The ladder first (model sets the band, effort climbs within it), then the cats
// that go by job: detective (testers, reviewers), scout, navigator, courier.
export const ROLES = Object.freeze([
  'kitten',
  'alley',
  'mouser',
  'housecat',
  'topcat',
  'professor',
  'wizard',
  'detective',
  'scout',
  'navigator',
  'courier',
])

export const ROLE_INFO = {
  kitten: { name: 'Kitten', color: '#C8651B', look: 'a pink bow, tangled in a ball of yarn' },
  alley: { name: 'Alley cat', color: '#B0412F', look: 'a red bandana, chasing a mouse' },
  mouser: { name: 'Mouser', color: '#A87B12', look: 'a fresh catch: a wriggling blue fish' },
  housecat: { name: 'House cat', color: '#2F6FB5', look: 'typing on a little laptop' },
  topcat: { name: 'Top cat', color: '#5F6B7A', look: 'a top hat, twirling a cane' },
  professor: { name: 'Professor', color: '#4B5BBF', look: 'a mortarboard and round glasses, reading a book' },
  wizard: { name: 'Wizard', color: '#7A4FB0', look: 'a starry hat, a wand that sparkles' },
  detective: { name: 'Detective', color: '#2E8B57', look: 'a deerstalker, sweeping a magnifying glass' },
  scout: { name: 'Scout', color: '#C2477A', look: 'a ranger cap, peering through binoculars' },
  navigator: { name: 'Navigator', color: '#1F8A8A', look: "a captain's hat, holding up a map" },
  courier: { name: 'Courier', color: '#7D7D79', look: 'a cap, carrying a parcel' },
}

export const stamp = (f, x, y, rows, map, cls) =>
  rows.forEach((row, dy) => [...row].forEach((ch, dx) => map[ch] && f(x + dx, y + dy, 1, 1, map[ch], cls)))

const FUR = { o: ORANGE, O: '#A94F33', c: '#F6DCC5', k: INK, w: '#FFFFFF', p: '#E8909F', b: '#F2A6A0' }
const WHISKER = '#E9CDB8'

// A chibi cat sitting, seen from the front: tall pointed ears (y 2-5), a wide head that
// narrows to the chin (y 6-14), big eyes, a pink nose and a "w" mouth, whiskers, a pear-
// shaped body with a cream belly (y 15-21), front paws tucked in (they step: groups `la`
// and `lb`) and a striped tail curling up on the left. `paw` > 0 lifts the right paw to
// hold a prop at that height (smaller is higher); `pawCls` lets it move with the prop.
export const catBody = (f, paw = 0, pawCls) => {
  stamp(
    f,
    0,
    2,
    [
      '........o..........o..........',
      '.......oo..........oo.........',
      '.......opo........opo.........',
      '......oppo........oppo........',
      '......oooooOoOoOoooooo........',
      '.....oooooooooooooooooo.......',
      '.....oooooooOoOoooooooo.......',
      '.....ooowkoooooooowkooo.......',
      '.....oookkooooooookkooo.......',
      '.....ooooocccppcccooooo.......',
      '.....bbooocckcckccooobb.......',
      '......oooooooooooooooo........',
      '.......oooooooooooooo.........',
      '........oooooooooooo..........',
      '.......ooooccccccoooo.........',
      '.......oooccccccccooo.........',
      '......oooocccccccccooo........',
      '......oooocccccccccooo........',
      '......ooOocccccccccoOoo.......',
      '......oooocccccccccoooo.......',
    ],
    FUR,
  )
  // whiskers, two a side
  f(2, 11, 3, 1, WHISKER)
  f(2, 13, 3, 1, WHISKER)
  f(23, 11, 3, 1, WHISKER)
  f(23, 13, 3, 1, WHISKER)
  // tail
  stamp(f, 1, 15, ['oo.', 'oO.', 'oo.', 'oO.', '.oo', '..oOo', '...ooo'], FUR)
  // haunches and front paws (they step)
  f(6, 22, 3, 1, ORANGE)
  f(19, 22, 3, 1, ORANGE)
  stamp(f, 10, 21, ['ccc', 'cOc'], FUR, 'la')
  stamp(f, 16, 21, ['ccc', 'cOc'], FUR, 'lb')
  if (paw) {
    stamp(f, 21, paw, ['ooo', 'ccc'], FUR, pawCls)
  }
}

const GOLD = '#E0B23A'
const STEEL = '#C9CED6'

// Props stay small: a hat sits between the ears, a thing to hold sits by the right paw.
const COSTUMES = {
  // Kitten: a pink bow on one ear, a little ball of yarn by its paws.
  kitten: f => {
    catBody(f)
    stamp(f, 19, 2, ['pp.pp', '.pPp.', 'pp.pp'], { p: '#F08FA8', P: '#C2476A' })
    stamp(f, 23, 18, ['.rr.', 'rRrr', 'rrRr', '.rr.'], { r: '#E86A8A', R: '#B03A5A' }, 'yb')
    f(22, 21, 1, 1, '#E86A8A', 'yb')
  },
  // Alley cat: a red bandana round the neck, a tiny mouse scurrying ahead.
  alley: f => {
    catBody(f)
    stamp(f, 8, 15, ['rrrrrrrrrrrr', '..rrwrrrrr..', '....rrrr....', '.....rr.....'], { r: '#D0392B', w: '#FFFFFF' })
    stamp(f, 24, 20, ['.gg.', 'gggk', '.p.t'], { g: '#9A9A96', k: INK, p: '#E8909F', t: '#9A9A96' }, 'ms')
  },
  // Mouser: a fresh catch in its mouth, a small blue fish that wriggles.
  mouser: f => {
    catBody(f)
    stamp(f, 15, 12, ['b....bb.', 'bbbbbbbb', 'b....bb.'], { b: '#4A90D9' }, 'fs')
    f(21, 13, 1, 1, '#FFFFFF', 'fs')
  },
  // House cat: a little laptop by its paws; the screen flickers.
  housecat: f => {
    catBody(f, 18)
    stamp(f, 23, 15, ['ssssss', 'sbbbbs', 'sbbbbs', 'ssssss', 'ggggggg'], { s: '#5B626E', b: '#2F6FD0', g: STEEL })
    stamp(f, 24, 16, ['B.BB', 'BB.B'], { B: '#CFE6FF' }, 'sc')
  },
  // Top cat: a small top hat between the ears and a bow tie.
  topcat: f => {
    catBody(f)
    stamp(f, 11, 0, ['.rrrr.', '.rhhr.', '.rhhr.', '.bbbb.', 'rrrrrr'], { h: '#2A2A2A', r: '#8A857E', b: ORANGE })
    stamp(f, 11, 15, ['kk..kk', 'kkkkkk', 'kk..kk'], { k: '#2A2A2A' }, 'bt')
  },
  // Professor: round glasses and a small book in its paw; a page turns.
  professor: f => {
    catBody(f, 17)
    const g = '#E8E8E8'
    for (const ex of [7, 17]) {
      f(ex, 8, 4, 1, g)
      f(ex, 11, 4, 1, g)
      f(ex - 1, 9, 1, 2, g)
      f(ex + 4, 9, 1, 2, g)
    }
    f(11, 9, 6, 1, g)
    stamp(f, 23, 15, ['bbbbbb', 'bwwbww', 'bwlbwl', 'bbbbbb'], { b: '#7A2E2E', w: '#F6F4EE', l: '#9A9A96' })
    stamp(f, 27, 16, ['w', 'l'], { w: '#FFFFFF', l: '#9A9A96' }, 'pg')
  },
  // Wizard: a small starry hat between the ears; sparkles drift by.
  wizard: f => {
    catBody(f)
    stamp(f, 11, 0, ['...p..', '..ppp.', '..pyp.', '.ppppp', 'pppppp'], { p: '#6B3FA0', y: '#F5D33A' })
    stamp(f, 24, 4, ['.y.', 'yYy', '.y.'], { y: '#F5D33A', Y: '#FFFFFF' }, 'sp')
    f(27, 9, 1, 1, '#F5D33A', 'sp2')
  },
  // Detective: a small magnifying glass held up to the side; it sweeps.
  detective: f => {
    catBody(f, 17, 'mg')
    stamp(f, 23, 10, ['.kkk.', 'kgGgk', 'kgggk', '.kkk.', '...h.', '....h'], { k: '#3A3A3A', g: '#BFE3F5', G: '#FFFFFF', h: '#8A5A2B' }, 'mg')
  },
  // Scout: small binoculars hanging round the neck; the lenses glint.
  scout: f => {
    catBody(f)
    f(9, 15, 1, 2, '#5A4A3A')
    f(18, 15, 1, 2, '#5A4A3A')
    stamp(f, 10, 16, ['kkk..kkk', 'kbk..kbk', 'kkkkkkkk'], { k: '#2A2A2A', b: '#5A7FA6' })
    stamp(f, 11, 17, ['w....w'], { w: '#FFFFFF' }, 'gl')
  },
  // Navigator: a small captain's hat between the ears.
  navigator: f => {
    catBody(f)
    stamp(f, 10, 1, ['.wwwwww.', 'wwwyywww', 'nnnnnnnn', '.kkkkkk.'], { w: '#F3F3F0', y: GOLD, n: '#1F3A6A', k: '#2A2A2A' })
    stamp(f, 24, 17, ['mmmmm', 'mbmgm', 'mmbbm', 'mgmxm'], { m: '#EADBB4', b: '#4A90D9', g: '#6BA368', x: '#D0392B' }, 'mp')
  },
  // Courier: a small parcel by its paws that bounces.
  courier: f => {
    catBody(f, 17)
    stamp(f, 23, 17, ['bbbbbb', 'bBttBb', 'bbttbb', 'bBttBb', 'bbbbbb'], { b: '#C49A5A', B: '#A67C3D', t: '#D9C9A0' }, 'pc')
  },
  plain: f => catBody(f),
}

// Pure CSS: feet step, the body bobs, each cat's prop adds its own motion.
// Periods divide one second so a once-a-second redraw keeps them in phase.
export const CAT_CSS = `<style>
.run .la{animation:cc-st .5s steps(1) infinite}.run .lb{animation:cc-st .5s steps(1) infinite -.25s}
.run .bd{animation:cc-bob .5s steps(1) infinite -.125s}
.run g{transform-box:fill-box}
@keyframes cc-st{50%{transform:translateY(-1px)}}@keyframes cc-bob{50%{transform:translateY(1px)}}
@keyframes cc-blink{50%{opacity:.15}}@keyframes cc-up{50%{transform:translateY(-1px)}}
.c-kitten.run .yb{animation:cc-roll 1s ease-in-out infinite}
@keyframes cc-roll{0%,100%{transform:translateX(-1px)}50%{transform:translateX(2px)}}
.c-alley.run .ms{animation:cc-dash .5s steps(2) infinite}
@keyframes cc-dash{0%{transform:translateX(0)}100%{transform:translateX(2px)}}
.c-mouser.run .fs{transform-origin:0 50%;animation:cc-wiggle .5s ease-in-out infinite}
@keyframes cc-wiggle{0%,100%{transform:rotate(-8deg)}50%{transform:rotate(8deg)}}
.c-housecat.run .sc{animation:cc-blink .25s steps(1) infinite}
.c-topcat.run .bt{animation:cc-up .5s steps(1) infinite}
@keyframes cc-twirl{0%,100%{transform:rotate(-12deg)}50%{transform:rotate(12deg)}}
.c-professor.run .pg{animation:cc-blink 1s steps(1) infinite}
.c-wizard.run .sp{animation:cc-blink .5s steps(1) infinite}
.c-wizard.run .sp2{animation:cc-blink .5s steps(1) infinite -.25s}
.c-detective.run .mg{animation:cc-sweep 1s ease-in-out infinite}
@keyframes cc-sweep{0%,100%{transform:translate(-1px,0)}50%{transform:translate(1px,2px)}}
.c-scout.run .gl{animation:cc-blink 1s steps(1) infinite}
.c-navigator.run .mp{transform-origin:0 100%;animation:cc-flutter .5s ease-in-out infinite}
@keyframes cc-flutter{50%{transform:skewY(4deg)}}
.c-courier.run .pc{animation:cc-up .5s steps(1) infinite}
@media (prefers-reduced-motion: reduce){.run,.run g{animation:none!important}}
</style>`

const CAT_SCALE = 1.1

// Body and props nest inside `bd` so a prop rides the bob and adds its own motion;
// feet stay outside it and step on their own. `mirror` flips the cat inside its own
// box (x .. x + CAT_BOX * scale) so it faces left.
export const cat = (x, y, role, opts = {}) => {
  const { dim = false, isWorking = false, scale = CAT_SCALE, mirror = false } = opts
  const known = Object.prototype.hasOwnProperty.call(COSTUMES, role) && role !== 'plain'
  const groups = new Map([['bd', []]])
  const f = (cx, cy, w, h, c, cls = 'bd') => {
    if (!groups.has(cls)) groups.set(cls, [])
    groups.get(cls).push(`<rect x="${cx}" y="${cy}" width="${w}" height="${h}" fill="${c}"/>`)
  }
  ;(known ? COSTUMES[role] : COSTUMES.plain)(f)
  const group = cls => `<g class="${cls}">${(groups.get(cls) ?? []).join('')}</g>`
  const props = [...groups.keys()].filter(k => k !== 'bd' && k !== 'la' && k !== 'lb')
  const body = `<g class="bd">${groups.get('bd').join('')}${props.map(group).join('')}</g>`
  const place = mirror ? `translate(${x + CAT_BOX * scale},${y}) scale(${-scale},${scale})` : `translate(${x},${y}) scale(${scale})`
  const cls = `c-${known ? role : 'plain'}${isWorking ? ' run' : ''}`
  return `<g transform="${place}" opacity="${dim ? 0.45 : 1}" shape-rendering="crispEdges"><g class="${cls}">${body}${group('la')}${group('lb')}</g></g>`
}
