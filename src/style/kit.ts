import type {
	ButtonGraphicsGaugeElement,
	ButtonGraphicsTextElement,
	CompanionPresetFeedbackStyleOverride,
	SomeButtonGraphicsElement,
} from '@companion-module/base'
import type { Hue, IconRef, LevelSource, Look, PresetFeedbackRef, PresetState } from '../catalog/types.js'
import { MODULE_ID } from '../catalog/types.js'
import { DB_FLOOR } from '../catalog/constants.js'
import { ICONS } from './icons.js'
import { FILL, HUES, METER_STOPS, TEXT_HIGH, TEXT_MID, WHITE, activeEdge, edge, mix, wash } from './tokens.js'

/**
 * Layered “sustain button”: dark fill, thin hue frame, tinted glyph, white label.
 * Element ids are stable so feedback overrides can target them:
 * `fill`, `frame`, `icon`, `icon_alt`, `icon_<name>`, `label`, `caption`, `value`, `sub`, `gauge`.
 */

export function iconKey(ref: IconRef): string {
	return `${ref.name}:${ref.hue}`
}

function iconData(ref: IconRef): string {
	const data = ICONS[iconKey(ref)]
	if (!data) throw new Error(`Missing icon ${iconKey(ref)} — run yarn generate:icons`)
	return data
}

function text(
	id: string,
	value: string,
	box: { y: number; h: number },
	opts: Partial<Pick<ButtonGraphicsTextElement, 'color' | 'weight' | 'fontsize'>> = {},
): ButtonGraphicsTextElement {
	return {
		type: 'text',
		id,
		name: id,
		x: 6,
		y: box.y,
		width: 88,
		height: box.h,
		text: value,
		fontsize: opts.fontsize ?? 90,
		fontsizeAllowShrink: true,
		weight: opts.weight ?? 'normal',
		color: opts.color ?? TEXT_HIGH,
		halign: 'center',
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
	const out = chrome(look.hue)
	const tint = HUES[look.hue].bright
	switch (look.kind) {
		case 'button': {
			if (look.icon) {
				out.push(image('icon', look.icon, true))
				if (look.alt?.icon) out.push(image('icon_alt', look.alt.icon, false))
				for (const extra of look.extraIcons ?? []) out.push(image(`icon_${extra.name}`, extra, false))
				out.push(text('label', look.label, { y: 60, h: 28 }))
			} else {
				out.push(text('label', look.label, { y: 18, h: 64 }, { weight: 'bold' }))
			}
			return out
		}
		case 'key': {
			out.push(text('caption', look.caption, { y: 9, h: 18 }, { color: tint }))
			out.push(text('value', look.value, { y: 26, h: look.sub ? 44 : 60 }, { weight: 'bold' }))
			if (look.sub) out.push(text('sub', look.sub, { y: 72, h: 18 }, { color: TEXT_MID }))
			return out
		}
		case 'meter': {
			out.push(text('label', look.label, { y: 9, h: 26 }, { weight: 'bold' }))
			out.push(gauge(look.level, { y: 42, h: 16 }))
			out.push(text('sub', look.sub, { y: 66, h: 22 }, { color: TEXT_MID }))
			return out
		}
		case 'display': {
			out.push(text('caption', look.caption, { y: 8, h: 18 }, { color: tint }))
			if (look.level) {
				out.push(text('value', look.value, { y: 28, h: look.sub ? 26 : 34 }, { weight: 'bold' }))
				if (look.sub) out.push(text('sub', look.sub, { y: 56, h: 14 }, { color: TEXT_MID }))
				out.push(gauge(look.level, { y: 74, h: 12 }))
			} else {
				out.push(text('value', look.value, { y: 28, h: look.sub ? 38 : 54 }, { weight: 'bold' }))
				if (look.sub) out.push(text('sub', look.sub, { y: 68, h: 20 }, { color: TEXT_MID }))
			}
			return out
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

/** Map a semantic state onto element overrides, skipping elements the look does not have. */
export function stateOverrides(look: Look, state: PresetState, hue: Hue = look.hue): Override[] {
	const ids = elementIds(lookElements(look))
	const has = (id: string) => ids.has(id)
	const primary = has('value') ? 'value' : 'label'
	const out: Override[] = []
	switch (state) {
		case 'active':
			out.push(o('frame', 'color', wash(hue)), o('frame', 'borderColor', activeEdge(hue)))
			break
		case 'running':
			out.push(o('frame', 'color', wash(hue)), o('frame', 'borderColor', activeEdge(hue)))
			if (has('icon_alt')) out.push(o('icon', 'enabled', false), o('icon_alt', 'enabled', true))
			if (look.kind === 'button' && look.alt?.label) out.push(o('label', 'text', look.alt.label))
			break
		case 'warn': {
			const warnHue: Hue = hue === look.hue ? 'warning' : hue
			out.push(o('frame', 'borderColor', HUES[warnHue].color), o(primary, 'color', HUES[warnHue].bright))
			break
		}
		case 'muted':
			out.push(o('frame', 'color', wash('danger')), o('frame', 'borderColor', HUES.danger.color))
			if (has('sub')) out.push(o('sub', 'text', 'MUTED'), o('sub', 'color', HUES.danger.bright))
			else if (has('value')) out.push(o('value', 'text', 'MUTED'), o('value', 'color', HUES.danger.bright))
			else out.push(o('label', 'color', HUES.danger.bright))
			break
		case 'dim':
			for (const id of ['value', 'label', 'icon', 'sub', 'gauge']) if (has(id)) out.push(o(id, 'opacity', 35))
			break
		case 'flash':
			out.push(o('frame', 'color', mix(WHITE, FILL, 0.18)), o('frame', 'borderColor', WHITE))
			break
	}
	return out.filter((x) => has(x.elementId))
}

/** Overrides for a preset feedback ref (semantic state or explicit). */
export function feedbackOverrides(look: Look, ref: PresetFeedbackRef): Override[] {
	if (ref.overrides) return ref.overrides.map((x) => o(x.element, x.property, x.value))
	return stateOverrides(look, ref.state, ref.hue)
}
