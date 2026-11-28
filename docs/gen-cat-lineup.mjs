// Regenerates docs/cat-lineup.svg and docs/roles/*.svg: node docs/gen-cat-lineup.mjs
// The cats come straight from the mod's hooks/cat-art.mjs.
// Optional: `--scale N --out file.svg` draws a zoomed line-up only, for pixel checks.
import { mkdirSync, writeFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import { CAT_BOX, CAT_CSS, ROLES, ROLE_INFO, cat } from '../hooks/cat-art.mjs'

const WHO = {
  kitten: ['Haiku', 'any effort'],
  alley: ['Sonnet', 'low / medium'],
  mouser: ['Sonnet high+', 'or Opus low'],
  housecat: ['Opus', 'medium'],
  topcat: ['Opus', 'high'],
  professor: ['Opus', 'xhigh / max'],
  wizard: ['Fable', 'any effort'],
  detective: ['testers and', 'reviewers'],
  scout: ['Explore agents', 'read-only search'],
  navigator: ['Plan agents', 'charts the course'],
  courier: ['any other model', 'delivers'],
}

const arg = name => {
  const i = process.argv.indexOf(name)
  return i > 0 ? process.argv[i + 1] : undefined
}
const S = Number(arg('--scale') ?? 4)
const out = arg('--out') ?? fileURLToPath(new URL('./cat-lineup.svg', import.meta.url))

const css = /<style>([\s\S]*)<\/style>/.exec(CAT_CSS)[1]
const W = Math.max(170, CAT_BOX * S + 50)
const top = 20
const base = top + 28 * S
const H = base + 90
const total = W * ROLES.length
let svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${total} ${H}" width="${total}" height="${H}" font-family="-apple-system,Segoe UI,Helvetica,Arial,sans-serif"><style>${css} text{fill:#C9D0DB;font-size:13px;text-anchor:middle} .n{font-weight:700;font-size:14px;fill:#EEF1F5} rect{shape-rendering:crispEdges}</style><rect width="${total}" height="${H}" fill="#2B2A27"/>`
ROLES.forEach((role, i) => {
  const cx = i * W + W / 2
  const { name, color } = ROLE_INFO[role]
  const [a, b] = WHO[role]
  svg += cat(cx - (CAT_BOX * S) / 2, top, role, { isWorking: true, scale: S })
  svg += `<rect x="${cx - 14}" y="${base + 14}" width="28" height="3" fill="${color}"/><text class="n" x="${cx}" y="${base + 32}">${name}</text><text x="${cx}" y="${base + 52}">${a}</text><text x="${cx}" y="${base + 70}">${b}</text>`
})
svg += '</svg>\n'
writeFileSync(out, svg)
console.log(`wrote ${out}`)

// One small working cat per role, for the README's table: docs/roles/<role>.svg.
if (!arg('--out')) {
  const R = 2
  const dir = fileURLToPath(new URL('./roles/', import.meta.url))
  mkdirSync(dir, { recursive: true })
  for (const role of ROLES) {
    const w = CAT_BOX * R
    const h = 28 * R
    writeFileSync(
      `${dir}${role}.svg`,
      `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${w} ${h}" width="${w}" height="${h}"><style>${css} rect{shape-rendering:crispEdges}</style>${cat(0, 0, role, { isWorking: true, scale: R })}</svg>\n`,
    )
  }
  console.log(`wrote ${ROLES.length} role badges to ${dir}`)
}
