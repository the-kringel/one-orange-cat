// The surface module that draws the cat (a `Client` in register.tsx).
//
// On the desktop it draws the state's self-animating SVG; where the surface has
// no Svg element it draws the one-line face instead. A click posts `pet` to the
// hooks module, which makes a calm cat dance.

import type { ClientModule, JsonValue } from 'claude-code'

type CatProps =
  | { kind: 'svg'; state: string; label: string; svg: string }
  | { kind: 'face'; state: string; label: string; face: string }

type SvgElement = (props: { source: string; alt: string; width?: number; height?: number }) => ReturnType<
  ClientModule
>

const WIDTH = 120 // CSS px: the 150x120 frame drawn at 80%
const HEIGHT = 96

const Cat: ClientModule<JsonValue, { isListening: true }> = (raw, surface) => {
  const props = raw as unknown as CatProps
  const { Box, Text } = surface.elements
  if (surface.state === undefined) {
    surface.onPointer(event => {
      if (event.type === 'down') surface.post({ type: 'pet' })
    })
    surface.post({ type: 'hello', elements: Object.keys(surface.elements) })
    surface.setState({ isListening: true })
  }
  const Svg = (surface.elements as unknown as { Svg?: SvgElement }).Svg
  if (props.kind === 'svg' && Svg) {
    return Box({
      children: Svg({ source: props.svg, alt: `Orange cat: ${props.label}`, width: WIDTH, height: HEIGHT }),
    })
  }
  const face = props.kind === 'face' ? props.face : '=^･ω･^='
  return Box({
    children: [Text({ color: '#d97757', children: face }), Text({ dimColor: true, children: ` ${props.label}` })],
  })
}

export default Cat
