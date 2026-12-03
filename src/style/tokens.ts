import type { Hue } from '../catalog/types.js'

/** Mirrored from sustain `packages/tokens/src/tokens.css` + `packages/ui/src/colors.module.css`. */

/** --surface-2: bars and the transport bar sustain's buttons sit on. */
export const FILL = 0x191919
/** --border-bright: neutral control outline. */
export const BORDER_NEUTRAL = 0x2c2c2c
export const TEXT_HIGH = 0xf4f4f4
export const TEXT_MID = 0x989898
export const TEXT_LOW = 0x666666
export const WHITE = 0xffffff
/** --rec: playing / current edge (SongRow / section playing chrome). */
export const REC = 0xe5484d

export type HueTokens = {
	/** --ui-color: glyph, active border. */
	color: number
	/** --ui-bright: tinted label. */
	bright: number
	/** --ui-solid: filled background. */
	solid: number
}

export const HUES: Record<Hue, HueTokens> = {
	accent: { color: 0x2f9c68, bright: 0x48b57e, solid: 0x14683f },
	danger: { color: 0xe06e5a, bright: 0xea8f7d, solid: REC },
	warning: { color: 0xf5a524, bright: 0xf7bb54, solid: 0x7a4f0f },
	tracks: { color: 0xb47ab7, bright: 0xcb95ce, solid: 0x673e69 },
	pad: { color: 0x7f8cd5, bright: 0x98a6ea, solid: 0x424b7e },
	click: { color: 0x32a0c5, bright: 0x5cb8da, solid: 0x32a0c5 },
	neutral: { color: 0xc6c6c6, bright: TEXT_HIGH, solid: 0x313131 },
}

/** `color-mix(in srgb, a pct%, b)`. */
export function mix(a: number, b: number, pct: number): number {
	const ch = (c: number, shift: number) => (c >> shift) & 0xff
	const blend = (shift: number) => Math.round(ch(a, shift) * pct + ch(b, shift) * (1 - pct))
	return (blend(16) << 16) | (blend(8) << 8) | blend(0)
}

/** Rest border: --ui-edge (40% hue). Neutral uses --border-bright. */
export function edge(hue: Hue): number {
	return hue === 'neutral' ? BORDER_NEUTRAL : mix(HUES[hue].color, FILL, 0.4)
}

/** Active wash: sustain `data-active` is 14% hue; a touch stronger reads on a key. */
export function wash(hue: Hue): number {
	return hue === 'neutral' ? mix(TEXT_HIGH, FILL, 0.12) : mix(HUES[hue].color, FILL, 0.2)
}

/** Active border: full hue; neutral active tone uses --text-mid. */
export function activeEdge(hue: Hue): number {
	return hue === 'neutral' ? TEXT_MID : HUES[hue].color
}

/** Meter stops (dBFS): green → amber → red, like sustain's Meter. */
export const METER_STOPS = [
	{ value: -60, color: HUES.accent.color },
	{ value: -18, color: HUES.warning.color },
	{ value: -6, color: HUES.danger.solid },
] as const
