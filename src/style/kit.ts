import type {
	ButtonGraphicsGaugeElement,
	ButtonGraphicsTextElement,
	CompanionPresetFeedbackStyleOverride,
	SomeButtonGraphicsElement,
} from '@companion-module/base'
import type { Hue, IconRef, LevelSource, Look, PresetFeedbackRef, PresetState, SplitColumn } from '../catalog/types.js'
import { MODULE_ID } from '../catalog/types.js'
import { DB_FLOOR } from '../catalog/constants.js'
import { ICONS } from './icons.js'
import { FILL, HUES, METER_STOPS, REC, TEXT_HIGH, TEXT_MID, WHITE, activeEdge, edge, mix, wash } from './tokens.js'

/**
 * Layered “sustain button”: dark fill, thin hue frame, tinted glyph, white label.
 * Element ids are stable so feedback overrides can target them:
 * `fill`, `frame`, `icon`, `icon_alt`, `icon_<name>`, `label`, `caption`, `value`, `sub`, `gauge`,
 * and for `split` looks: `frame_left` / `frame_right`, `left_*` / `right_*`.
 */

export function iconKey(ref: IconRef): string {
	return `${ref.name}:${ref.hue}`
}

/** PNG data URI for a Material Symbol × hue (same bytes Companion embeds). */
export function iconData(ref: IconRef): string {
	const data = ICONS[iconKey(ref)]
	if (!data) throw new Error(`Missing icon ${iconKey(ref)} — run yarn generate:icons`)
	return data
}

function text(
	id: string,
	value: string,
	box: { x: number; y: number; w: number; h: number },
	opts: Partial<Pick<ButtonGraphicsTextElement, 'color' | 'weight' | 'fontsize' | 'halign'>> = {},
): ButtonGraphicsTextElement {
	return {
		type: 'text',
		id,
		name: id,
		x: box.x,
		y: box.y,
		width: box.w,
		height: box.h,
		text: value,
		fontsize: opts.fontsize ?? 90,
		fontsizeAllowShrink: true,
		weight: opts.weight ?? 'normal',
		color: opts.color ?? TEXT_HIGH,
		halign: opts.halign ?? 'center',
		valign: 'center',
	}
}

function gaugeValue(level: LevelSource): string {
	return 'variable' in level ? `$(${MODULE_ID}:${level.variable})` : `$(local:${level.local})`
}

/**
 * Companion getNumber() defaults a failed expression to 0. With max=0 that draws a
 * full bar. Coerce the level variable and fall back to the meter floor when missing.
 */
function gaugeExpression(level: LevelSource): string {
	return `(${gaugeValue(level)} ?? ${DB_FLOOR}) + 0`
}

function gauge(level: LevelSource, box: { y: number; h: number }): ButtonGraphicsGaugeElement {
	return {
		type: 'gauge',
		id: 'gauge',
		name: 'meter',
		x: 12,
		y: box.y,
		width: 76,
		height: box.h,
		orientation: 'horizontal',
		value: { isExpression: true, value: gaugeExpression(level) },
		min: DB_FLOOR,
		max: 0,
		fillEnabled: true,
		multiColour: true,
		trackStyle: 'dimmed',
		stops: METER_STOPS.map((s) => ({ value: s.value, color: s.color, gradient: false })),
	}
}

function chrome(hue: Hue): SomeButtonGraphicsElement[] {
	return [
		{ type: 'box', id: 'fill', name: 'fill', x: 0, y: 0, width: 100, height: 100, color: FILL },
		{
			type: 'box',
			id: 'frame',
			name: 'frame',
			x: 4,
			y: 4,
			width: 92,
			height: 92,
			color: FILL,
			cornerRadius: 10,
			borderWidth: 3,
			borderColor: edge(hue),
			borderPosition: 'inside',
		},
	]
}

function columnFrame(id: 'frame_left' | 'frame_right', hue: Hue, x: number, strong = false): SomeButtonGraphicsElement {
	const borderColor = strong ? (hue === 'danger' ? REC : activeEdge(hue)) : edge(hue)
	return {
		type: 'box',
		id,
		name: id,
		x,
		y: 4,
		width: 44,
		height: 92,
		color: strong && hue === 'danger' ? mix(REC, FILL, 0.08) : FILL,
		cornerRadius: 8,
		borderWidth: 3,
		borderColor,
		borderPosition: 'inside',
	}
}

function columnTexts(side: 'left' | 'right', col: SplitColumn, hue: Hue, x: number): SomeButtonGraphicsElement[] {
	const tint = HUES[hue].bright
	const w = 36
	const tx = x + 4
	const out: SomeButtonGraphicsElement[] = [
		text(`${side}_caption`, col.caption, { x: tx, y: 8, w, h: 16 }, { color: tint, fontsize: 70 }),
		text(`${side}_value`, col.value, { x: tx, y: col.sub ? 28 : 30, w, h: col.sub ? 36 : 52 }, { weight: 'bold' }),
	]
	if (col.sub) out.push(text(`${side}_sub`, col.sub, { x: tx, y: 68, w, h: 20 }, { color: TEXT_MID, fontsize: 70 }))
	return out
}

function image(id: string, ref: IconRef, enabled: boolean): SomeButtonGraphicsElement {
	return {
		type: 'image',
		id,
		name: id,
		x: 25,
		y: 12,
		width: 50,
		height: 44,
		base64Image: iconData(ref),
		fillMode: 'fit',
		halign: 'center',
		valign: 'center',
		enabled,
	}
}

/** Layered elements for a look. */
export function lookElements(look: Look): SomeButtonGraphicsElement[] {
	const tint = HUES[look.hue].bright
	switch (look.kind) {
		case 'button': {
			const out = chrome(look.hue)
			if (look.icon) {
				out.push(image('icon', look.icon, true))
				if (look.alt?.icon) out.push(image('icon_alt', look.alt.icon, false))
				for (const extra of look.extraIcons ?? []) out.push(image(`icon_${extra.name}`, extra, false))
				out.push(text('label', look.label, { x: 6, y: 60, w: 88, h: 28 }))
			} else {
				out.push(text('label', look.label, { x: 6, y: 18, w: 88, h: 64 }, { weight: 'bold' }))
			}
			return out
		}
		case 'key': {
			const out = chrome(look.hue)
			out.push(text('caption', look.caption, { x: 6, y: 9, w: 88, h: 18 }, { color: tint }))
			out.push(text('value', look.value, { x: 6, y: 26, w: 88, h: look.sub ? 44 : 60 }, { weight: 'bold' }))
			if (look.sub) out.push(text('sub', look.sub, { x: 6, y: 72, w: 88, h: 18 }, { color: TEXT_MID }))
			return out
		}
		case 'meter': {
			const out = chrome(look.hue)
			out.push(text('label', look.label, { x: 6, y: 9, w: 88, h: 26 }, { weight: 'bold' }))
			out.push(gauge(look.level, { y: 42, h: 16 }))
			out.push(text('sub', look.sub, { x: 6, y: 66, w: 88, h: 22 }, { color: TEXT_MID }))
			return out
		}
		case 'display': {
			const out = chrome(look.hue)
			out.push(text('caption', look.caption, { x: 6, y: 8, w: 88, h: 18 }, { color: tint }))
			if (look.level) {
				out.push(text('value', look.value, { x: 6, y: 28, w: 88, h: look.sub ? 26 : 34 }, { weight: 'bold' }))
				if (look.sub) out.push(text('sub', look.sub, { x: 6, y: 56, w: 88, h: 14 }, { color: TEXT_MID }))
				out.push(gauge(look.level, { y: 74, h: 12 }))
			} else {
				out.push(text('value', look.value, { x: 6, y: 28, w: 88, h: look.sub ? 38 : 54 }, { weight: 'bold' }))
				if (look.sub) out.push(text('sub', look.sub, { x: 6, y: 68, w: 88, h: 20 }, { color: TEXT_MID }))
			}
			return out
		}
		case 'split': {
			const leftHue = look.leftHue ?? look.hue
			const rightHue = look.rightHue ?? look.hue
			return [
				{ type: 'box', id: 'fill', name: 'fill', x: 0, y: 0, width: 100, height: 100, color: FILL },
				columnFrame('frame_left', leftHue, 4, look.leftStrong),
				columnFrame('frame_right', rightHue, 52, look.rightStrong),
				...columnTexts('left', look.left, leftHue, 4),
				...columnTexts('right', look.right, rightHue, 52),
			]
		}
	}
}

/** Ids of every element (including group-less nesting) for override validation. */
export function elementIds(elements: readonly SomeButtonGraphicsElement[]): Set<string> {
	const ids = new Set<string>()
	for (const el of elements) {
		if (el.id) ids.add(el.id)
		if (el.type === 'group') for (const id of elementIds(el.children)) ids.add(id)
	}
	return ids
}

type Override = Omit<CompanionPresetFeedbackStyleOverride, 'override'> & { override: string | number | boolean | null }

function o(elementId: string, elementProperty: string, override: Override['override']): Override {
	return { elementId, elementProperty, override }
}

/** Frames a semantic state should paint (single `frame`, or both split frames). */
function frameTargets(ids: Set<string>): string[] {
	if (ids.has('frame')) return ['frame']
	return ['frame_left', 'frame_right'].filter((id) => ids.has(id))
}

/** Map a semantic state onto element overrides, skipping elements the look does not have. */
export function stateOverrides(look: Look, state: PresetState, hue: Hue = look.hue): Override[] {
	const ids = elementIds(lookElements(look))
	const has = (id: string) => ids.has(id)
	const primary = has('value') ? 'value' : has('right_value') ? 'right_value' : 'label'
	const frames = frameTargets(ids)
	const out: Override[] = []
	switch (state) {
		case 'active':
			for (const f of frames) out.push(o(f, 'color', wash(hue)), o(f, 'borderColor', activeEdge(hue)))
			break
		case 'running':
			for (const f of frames) out.push(o(f, 'color', wash(hue)), o(f, 'borderColor', activeEdge(hue)))
			if (has('icon_alt')) out.push(o('icon', 'enabled', false), o('icon_alt', 'enabled', true))
			if (look.kind === 'button' && look.alt?.label) out.push(o('label', 'text', look.alt.label))
			break
		case 'warn': {
			const warnHue: Hue = hue === look.hue ? 'warning' : hue
			for (const f of frames) out.push(o(f, 'borderColor', HUES[warnHue].color))
			out.push(o(primary, 'color', HUES[warnHue].bright))
			break
		}
		case 'muted':
			for (const f of frames) out.push(o(f, 'color', wash('danger')), o(f, 'borderColor', HUES.danger.color))
			if (has('sub')) out.push(o('sub', 'text', 'MUTED'), o('sub', 'color', HUES.danger.bright))
			else if (has('value')) out.push(o('value', 'text', 'MUTED'), o('value', 'color', HUES.danger.bright))
			else out.push(o('label', 'color', HUES.danger.bright))
			break
		case 'dim':
			for (const id of [
				'value',
				'label',
				'icon',
				'sub',
				'gauge',
				'left_value',
				'right_value',
				'left_sub',
				'right_sub',
			]) {
				if (has(id)) out.push(o(id, 'opacity', 35))
			}
			break
		case 'focus':
			for (const f of frames) {
				out.push(o(f, 'color', mix(WHITE, FILL, 0.12)), o(f, 'borderColor', WHITE))
			}
			break
		case 'flash':
			for (const f of frames) {
				out.push(o(f, 'color', mix(WHITE, FILL, 0.18)), o(f, 'borderColor', WHITE))
			}
			break
	}
	return out.filter((x) => has(x.elementId))
}

/** Overrides for a preset feedback ref (semantic state or explicit). */
export function feedbackOverrides(look: Look, ref: PresetFeedbackRef): Override[] {
	if (ref.overrides) return ref.overrides.map((x) => o(x.element, x.property, x.value))
	return stateOverrides(look, ref.state, ref.hue)
}
