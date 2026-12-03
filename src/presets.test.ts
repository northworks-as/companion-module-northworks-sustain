import type { CompanionLayeredButtonPresetDefinition, CompanionPresetGroupTemplate } from '@companion-module/base'
import { describe, expect, it } from 'vitest'
import { PRESET_DEFS } from './catalog/presets/index.js'
import { buildPresets } from './presets.js'
import { elementIds } from './style/kit.js'

const { structure, presets } = buildPresets()
const layered = (id: string) => presets[id] as CompanionLayeredButtonPresetDefinition

describe('buildPresets', () => {
	it('renders every preset as a layered button', () => {
		expect(Object.keys(presets).length).toBe(PRESET_DEFS.length)
		for (const id of Object.keys(presets)) expect(layered(id).type, id).toBe('layered')
	})

	it('places every preset in exactly one group', () => {
		const placed: string[] = []
		for (const section of structure) {
			for (const group of section.definitions) {
				if (typeof group === 'string') continue
				if (group.type === 'simple') placed.push(...group.presets)
				else placed.push(group.presetId)
			}
		}
		expect(placed.sort()).toEqual(PRESET_DEFS.map((p) => p.id).sort())
	})

	it('style overrides only target elements the preset has', () => {
		for (const [id, preset] of Object.entries(presets)) {
			const p = preset as CompanionLayeredButtonPresetDefinition
			const ids = elementIds(p.elements)
			for (const f of p.feedbacks) {
				for (const o of f.styleOverrides) expect(ids.has(o.elementId), `${id}: ${o.elementId}`).toBe(true)
			}
		}
	})

	it('embeds icon images', () => {
		const start = layered('start')
		const icon = start.elements.find((e) => e.id === 'icon')
		expect(icon?.type).toBe('image')
		expect(icon && 'base64Image' in icon ? icon.base64Image : '').toMatch(/^data:image\/png;base64,/)
	})

	it('binds rotate steps on dial presets', () => {
		const step = layered('rotary_level_tracks').steps[0]
		expect(step.rotate_left?.map((a) => a.actionId)).toEqual(['tracks_gain_down'])
		expect(step.rotate_right?.map((a) => a.actionId)).toEqual(['tracks_gain_up'])
		expect(step.down).toEqual([{ actionId: 'tracks_mute', options: { mode: 'toggle' } }])
	})

	it('rotary LCD text tracks live status like dedicated feedback presets', () => {
		const textOf = (id: string, elementId: string) => {
			const el = layered(id).elements.find((e) => e.id === elementId)
			return el && 'text' in el ? el.text : undefined
		}
		// Tempo nudge updates click.bpm, not song.bpm — same live var as tap / fb_click_bpm.
		expect(textOf('rotary_tempo', 'value')).toBe('$(northworks-sustain:click_bpm)')
		expect(textOf('tap', 'value')).toBe('$(northworks-sustain:click_bpm)')
		// Browse dial (1 col): focused section over playing song · current section.
		expect(textOf('rotary_browse', 'value')).toBe('$(northworks-sustain:section_cursor_label)')
		expect(textOf('rotary_browse', 'sub')).toBe(
			'▶ $(northworks-sustain:playing_title) · $(northworks-sustain:section_current_label)',
		)
		// Browse dial (2 col): left = current, right = focused.
		expect(textOf('rotary_browse_2col', 'left_value')).toBe('$(northworks-sustain:section_current_label)')
		expect(textOf('rotary_browse_2col', 'right_value')).toBe('$(northworks-sustain:section_cursor_label)')
		expect(layered('rotary_browse_2col').elements.some((e) => e.id === 'frame_left')).toBe(true)
		expect(layered('rotary_browse_2col').elements.some((e) => e.id === 'frame_right')).toBe(true)
		// Pad dial: ▶ sounding + PLAYING caption while running; white focus when pending differs.
		expect(textOf('rotary_pad', 'sub')).toBe('▶ $(northworks-sustain:pad_sounding)')
		const padPlaying = layered('rotary_pad').feedbacks.find(
			(f) => f.feedbackId === 'pad_running' && f.styleOverrides.some((o) => o.elementProperty === 'text'),
		)
		expect(padPlaying?.styleOverrides).toEqual(
			expect.arrayContaining([{ elementId: 'caption', elementProperty: 'text', override: 'PLAYING' }]),
		)
		const padFocus = layered('rotary_pad').feedbacks.find((f) => f.feedbackId === 'pad_pending_differs')
		expect(padFocus?.styleOverrides.some((o) => o.elementProperty === 'borderColor' && o.override === 0xffffff)).toBe(
			true,
		)
	})

	it('meters read dB variables through a gauge expression', () => {
		const gauge = layered('mute_tracks').elements.find((e) => e.type === 'gauge')
		expect(gauge && 'value' in gauge ? gauge.value : undefined).toEqual({
			isExpression: true,
			// Coerce + fall back to floor: Companion getNumber defaults failures to 0 (= full bar).
			value: '($(northworks-sustain:level_tracks) ?? -60) + 0',
		})
	})

	it('mute meter presets bake mode=toggle so Companion accepts the press', () => {
		expect(layered('mute_click').steps[0].down[0]).toEqual({
			actionId: 'mixer_click_mute',
			options: { mode: 'toggle' },
		})
	})

	it('ANDs the second-Jump hue with the waiting state', () => {
		const logic = layered('jump_alt').feedbacks.filter((f) => f.feedbackId === 'internal:logicOperator')
		expect(logic.length).toBe(3)
	})

	it('stem-type presets are template groups with feedback-driven locals', () => {
		const groups = structure
			.flatMap((s) => s.definitions as unknown[])
			.filter((g): g is CompanionPresetGroupTemplate => (g as CompanionPresetGroupTemplate).type === 'template')
		expect(groups.map((g) => g.presetId).sort()).toEqual(['fb_level_stem', 'mute_stem_type', 'rotary_level_stem'])
		const p = layered('mute_stem_type')
		expect(p.localVariables?.find((v) => v.variableName === 'role')?.variableType).toBe('simple')
		expect(p.steps[0].down[0]).toEqual({
			actionId: 'tracks_role_mute',
			options: { role: { isExpression: true, value: '$(local:role)' }, mode: 'toggle' },
		})
	})
})
