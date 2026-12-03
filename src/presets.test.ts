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
		const borderOf = (id: string, elementId: string) => {
			const el = layered(id).elements.find((e) => e.id === elementId)
			return el && 'borderColor' in el ? el.borderColor : undefined
		}
		const hasBorder = (id: string, color: number) =>
			layered(id).feedbacks.some((f) =>
				f.styleOverrides.some((o) => o.elementProperty === 'borderColor' && o.override === color),
			)
		const REC = 0xe5484d
		const WHITE = 0xffffff
		const YELLOW = 0xf5a524

		// Tempo nudge updates click.bpm, not song.bpm — same live var as tap / fb_click_bpm.
		expect(textOf('rotary_tempo', 'value')).toBe('$(northworks-sustain:click_bpm)')
		expect(textOf('tap', 'value')).toBe('$(northworks-sustain:click_bpm)')
		// Browse dial (1 col): section layout by default; song-big when cursor inactive.
		expect(textOf('rotary_browse', 'caption')).toBe('$(northworks-sustain:song_title)')
		expect(textOf('rotary_browse', 'value')).toBe('$(northworks-sustain:section_cursor_label)')
		expect(textOf('rotary_browse', 'sub')).toBe(
			'▶ $(northworks-sustain:playing_title) · $(northworks-sustain:section_current_label)',
		)
		const songBig = layered('rotary_browse').feedbacks.find(
			(f) =>
				f.feedbackId === 'section_cursor_active' &&
				f.isInverted &&
				f.styleOverrides.some((o) => o.elementId === 'value' && o.override === '$(northworks-sustain:song_title)'),
		)
		expect(songBig).toBeTruthy()
		expect(hasBorder('rotary_browse', REC)).toBe(true)
		expect(hasBorder('rotary_browse', WHITE)).toBe(true)
		expect(hasBorder('rotary_browse', YELLOW)).toBe(true)
		expect(
			layered('rotary_browse').feedbacks.some(
				(f) => f.feedbackId === 'jump_waiting' && f.styleOverrides.some((o) => o.override === YELLOW),
			),
		).toBe(true)
		// Idle hides the ▶ playing sub; no cue-column yellow on the 1-col dial.
		expect(
			layered('rotary_browse').feedbacks.some(
				(f) =>
					f.feedbackId === 'playing' &&
					f.isInverted &&
					f.styleOverrides.some((o) => o.elementId === 'sub' && o.elementProperty === 'opacity' && o.override === 0),
			),
		).toBe(true)
		expect(layered('rotary_browse').feedbacks.some((f) => f.feedbackId === 'section_cursor_is_cued')).toBe(false)

		// Browse dial (2 col): idle default = focused song | section (neutral, not red).
		expect(textOf('rotary_browse_2col', 'left_caption')).toBe('SONG $(northworks-sustain:song_index)')
		expect(textOf('rotary_browse_2col', 'left_value')).toBe('$(northworks-sustain:song_title)')
		expect(textOf('rotary_browse_2col', 'right_caption')).toBe('SECTION')
		expect(textOf('rotary_browse_2col', 'right_value')).toBe('$(northworks-sustain:section_cursor_label)')
		expect(borderOf('rotary_browse_2col', 'frame_left')).not.toBe(REC)
		expect(layered('rotary_browse_2col').elements.some((e) => e.id === 'frame_right')).toBe(true)
		// Playing + current section: red-left current / focus-right (section chrome).
		type LogicFb = {
			feedbackId: string
			children?: { default?: { feedbackId: string; isInverted?: boolean }[] }
			styleOverrides: { elementId: string; override: unknown }[]
		}
		const andPlaying = (sectionActive: boolean) =>
			(layered('rotary_browse_2col').feedbacks as LogicFb[]).find((f) => {
				if (f.feedbackId !== 'internal:logicOperator') return false
				const kids = f.children?.default ?? []
				const playing = kids.some((c) => c.feedbackId === 'playing' && !c.isInverted)
				const section = kids.some(
					(c) => c.feedbackId === 'section_current_active' && Boolean(c.isInverted) === !sectionActive,
				)
				return playing && section && f.styleOverrides.some((o) => o.elementId === 'frame_left' && o.override === REC)
			})
		const playingWithSection = andPlaying(true)
		expect(playingWithSection).toBeTruthy()
		expect(
			playingWithSection?.styleOverrides.some(
				(o) => o.elementId === 'left_value' && o.override === '$(northworks-sustain:section_current_label)',
			),
		).toBe(true)
		expect(
			playingWithSection?.styleOverrides.some(
				(o) => o.elementId === 'right_caption' && o.override === '$(northworks-sustain:song_title)',
			),
		).toBe(true)
		// Playing + no labelled current section (no tracks / empty chrome): both titles stay large.
		const playingNoSection = andPlaying(false)
		expect(playingNoSection).toBeTruthy()
		expect(
			playingNoSection?.styleOverrides.some((o) => o.elementId === 'left_caption' && o.override === 'PLAYING'),
		).toBe(true)
		expect(
			playingNoSection?.styleOverrides.some(
				(o) => o.elementId === 'left_value' && o.override === '$(northworks-sustain:playing_title)',
			),
		).toBe(true)
		expect(
			playingNoSection?.styleOverrides.some(
				(o) => o.elementId === 'right_value' && o.override === '$(northworks-sustain:song_title)',
			),
		).toBe(true)
		// Section layout and no-section layout are mutually gated on section_current_active.
		expect(playingWithSection).not.toBe(playingNoSection)
		expect(
			layered('rotary_browse_2col').feedbacks.some(
				(f) =>
					f.feedbackId === 'playing' &&
					f.isInverted &&
					f.styleOverrides.some((o) => o.elementId === 'right_sub' && o.override === 0),
			),
		).toBe(true)
		// Left cue: yellow label only — never yellow the left frame via section_cued.
		const leftCued = layered('rotary_browse_2col').feedbacks.filter((f) => f.feedbackId === 'section_cued')
		expect(leftCued.length).toBeGreaterThan(0)
		expect(leftCued.every((f) => f.styleOverrides.every((o) => o.elementId === 'left_sub'))).toBe(true)
		expect(hasBorder('rotary_browse_2col', WHITE)).toBe(true)
		expect(
			layered('rotary_browse_2col').feedbacks.some(
				(f) =>
					f.feedbackId === 'jump_waiting' &&
					f.styleOverrides.some((o) => o.elementId === 'frame_right' && o.override === YELLOW),
			),
		).toBe(true)
		expect(
			layered('rotary_browse_2col').feedbacks.some(
				(f) => f.feedbackId === 'jump_waiting' && f.styleOverrides.some((o) => o.elementId === 'frame_left'),
			),
		).toBe(false)

		// Song dial: never green hue; red / white / yellow jump only.
		expect(layered('rotary_song').elements.find((e) => e.id === 'frame' && 'borderColor' in e)).toBeTruthy()
		expect(hasBorder('rotary_song', REC)).toBe(true)
		expect(hasBorder('rotary_song', WHITE)).toBe(true)
		expect(layered('rotary_song').feedbacks.some((f) => f.feedbackId === 'playing' && !('children' in f))).toBe(false)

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
