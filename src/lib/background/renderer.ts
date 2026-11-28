import type { FxPalette } from "#/lib/background/palette"

export type LayerRenderer = {
  resize: (width: number, height: number) => void
  frame: (time: number, delta: number, scrollY: number) => void
  setPalette: (palette: FxPalette) => void
}
