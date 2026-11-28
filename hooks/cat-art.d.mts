// The cat crew's drawings, shared by the mod (hooks/crew.tsx) and the line-up
// generator (docs/gen-cat-lineup.mjs). Pure: no I/O.

/** Fills one rectangle of the 30×28 pixel grid; `cls` puts it in a named group. */
export type Fill = (x: number, y: number, w: number, h: number, c: string, cls?: string) => void

/** Each worker's cat, from the kitten (Haiku) up to the wizard (Fable), then the cats that go by job. */
export type Role =
  | 'kitten'
  | 'alley'
  | 'mouser'
  | 'housecat'
  | 'topcat'
  | 'professor'
  | 'wizard'
  | 'detective'
  | 'scout'
  | 'navigator'
  | 'courier'

/** The ladder (kitten to wizard), then the cats that go by job (detective, scout, navigator, courier). */
export declare const ROLES: readonly Role[]

/** A cat's display name, its accent (readable as text on light and dark panes) and what it wears or holds. */
export declare const ROLE_INFO: Record<Role, { name: string; color: string; look: string }>

/** The drawing grid's width in pixels (the cat and its props fit in it). */
export declare const CAT_BOX: number

/** All crew animations in one `<style>` block; `prefers-reduced-motion` stops them. */
export declare const CAT_CSS: string

export declare const ORANGE: string
export declare const INK: string

/** The shared cat: `paw` raises the right paw (negative is up); `pawCls` lets it move with a prop. */
export declare function catBody(f: Fill, paw?: number, pawCls?: string): void

/** Draws `rows` of characters at (x, y), one pixel each; `.` is transparent, other characters map through `map`. */
export declare function stamp(f: Fill, x: number, y: number, rows: string[], map: Record<string, string>, cls?: string): void

/**
 * One crew cat as an SVG `<g>`, placed at (x, y) and scaled. `isWorking` runs the steps and the
 * cat's own prop animation; `dim` greys it out (a finished worker); `mirror` faces it left.
 * An unknown role draws the plain cat.
 */
export declare function cat(
  x: number,
  y: number,
  role: Role | string,
  opts?: { dim?: boolean; isWorking?: boolean; scale?: number; mirror?: boolean },
): string
