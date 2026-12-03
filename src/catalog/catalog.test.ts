import { describe, expect, it } from 'vitest'
import { ACTION_BY_ID, ACTION_DEFS } from './actions.js'
import { buildCatalog, catalogJson } from './build.js'
import { KNOWN_OSC_ADDRESS_SET } from './constants.js'
import { CATALOG_FEEDBACK_DEFS, FEEDBACK_BY_ID, FEEDBACK_DEFS } from './feedbacks.js'
import { PRESET_CATEGORIES, PRESET_DEFS, PRESET_SECTION_NAMES } from './presets/index.js'
import { VARIABLE_DEFS } from './variables.js'
import type { PresetActionRef } from './types.js'

const uniq = (ids: string[]) => new Set(ids).size === ids.length

describe('buildCatalog', () => {
	it('is stable for a pinned version', () => {
		expect(catalogJson('0.0.0-test')).toBe(catalogJson('0.0.0-test'))
	})

	it('uses schemaVersion 1, module id and Companion 5.1', () => {
		const cat = buildCatalog('1.2.3')
		expect(cat.schemaVersion).toBe(1)
		expect(cat.moduleId).toBe('northworks-sustain')
		expect(cat.moduleVersion).toBe('1.2.3')
		expect(cat.minCompanionVersion).toBe('5.1.0')
	})

	it('has unique action / feedback / variable / preset ids', () => {
		expect(uniq(ACTION_DEFS.map((a) => a.id))).toBe(true)
		expect(uniq(FEEDBACK_DEFS.map((f) => f.id))).toBe(true)
		expect(uniq(VARIABLE_DEFS.map((v) => v.id))).toBe(true)
		expect(uniq(PRESET_DEFS.map((p) => p.id))).toBe(true)
	})

	it('only uses Companion-safe variable ids', () => {
		for (const v of VARIABLE_DEFS) expect(v.id, v.id).toMatch(/^[a-z0-9_]+$/)
	})

	it('every action oscAddress is a known sustain address', () => {
		for (const a of ACTION_DEFS) expect(KNOWN_OSC_ADDRESS_SET.has(a.oscAddress), a.oscAddress).toBe(true)
	})

	it('no longer sends the removed /sustain/transport/go', () => {
		expect(KNOWN_OSC_ADDRESS_SET.has('/sustain/transport/go')).toBe(false)
		expect(ACTION_BY_ID.get('transport_start')?.oscAddress).toBe('/sustain/transport/start')
	})

	it('excludes local / value feedbacks from the catalog', () => {
		expect(CATALOG_FEEDBACK_DEFS.some((f) => f.local)).toBe(false)
		const cat = buildCatalog('0.0.0')
		for (const id of [
			'section_current_active',
			'section_cursor_differs',
			'section_cursor_active',
			'section_cursor_is_cued',
			'role_level',
			'api_ok',
			'midi_sent_flash',
		]) {
			expect(
				cat.feedbacks.find((f) => f.id === id),
				id,
			).toBeUndefined()
		}
	})

	it('catalog feedback topicFields are topic.field paths', () => {
		for (const f of CATALOG_FEEDBACK_DEFS) expect(f.topicField, f.id).toMatch(/^[a-z]+\.[a-zA-Z]+$/)
	})

	it('catalog presets reference catalog actions and feedbacks only', () => {
		const cat = buildCatalog('0.0.0')
		const actionIds = new Set(cat.actions.map((a) => a.id))
		const feedbackIds = new Set(cat.feedbacks.map((f) => f.id))
		for (const p of cat.presets) {
			for (const id of p.actionIds) expect(actionIds.has(id), `${p.id} → ${id}`).toBe(true)
			for (const id of p.feedbackIds) expect(feedbackIds.has(id), `${p.id} → ${id}`).toBe(true)
		}
	})

	it('folds rotary actions into a dial preset’s actionIds', () => {
		const dial = buildCatalog('0.0.0').presets.find((p) => p.id === 'rotary_tempo')!
		expect(dial.actionIds).toEqual(expect.arrayContaining(['tempo_tap', 'tempo_nudge_down', 'tempo_nudge_up']))
	})

	it('marks dial rotate on browse / step actions', () => {
		expect(ACTION_BY_ID.get('song_focus_prev')?.rotate).toBe('left')
		expect(ACTION_BY_ID.get('song_focus_next')?.rotate).toBe('right')
		expect(ACTION_BY_ID.get('section_focus_prev')?.rotate).toBe('left')
		expect(ACTION_BY_ID.get('pad_pending_next')?.rotate).toBe('right')
		expect(ACTION_BY_ID.get('tracks_gain_up')?.rotate).toBe('right')
		expect(ACTION_BY_ID.get('view_prev')?.rotate).toBe('left')
	})

	it('projects look preview fields onto every catalog preset style', () => {
		const cat = buildCatalog('0.0.0')
		const byId = new Map(PRESET_DEFS.map((p) => [p.id, p]))
		for (const p of cat.presets) {
			const look = byId.get(p.id)!.look
			expect(p.style.kind, p.id).toBe(look.kind)
			expect(p.style.hue, p.id).toBe(look.hue)
			if (look.kind === 'button' && look.icon) {
				expect(p.style.png64, p.id).toMatch(/^data:image\/png;base64,/)
			} else {
				expect(p.style.png64, p.id).toBeUndefined()
			}
			if (look.kind === 'meter') {
				expect(p.style.gauge, p.id).toBe(true)
				expect(p.style.caption, p.id).toBe(look.label)
				expect(p.style.sub, p.id).toBe(look.sub)
			}
			if (look.kind === 'key' || look.kind === 'display') {
				expect(p.style.caption, p.id).toBe(look.caption)
				expect(p.style.value, p.id).toBe(look.value)
				if (look.sub) expect(p.style.sub, p.id).toBe(look.sub)
			}
		}
	})

	it('exports Start / Stop icons and a meter gauge for sustain preview', () => {
		const cat = buildCatalog('0.0.0')
		const start = cat.presets.find((p) => p.id === 'start')!
		expect(start.style).toMatchObject({ kind: 'button', hue: 'accent', text: 'Start' })
		expect(start.style.png64).toMatch(/^data:image\/png;base64,/)
		const stop = cat.presets.find((p) => p.id === 'stop')!
		expect(stop.style).toMatchObject({ kind: 'button', hue: 'danger', text: 'Stop' })
		expect(stop.style.png64).toMatch(/^data:image\/png;base64,/)
		const meter = cat.presets.find((p) => p.id === 'mute_click')!
		expect(meter.style).toMatchObject({
			kind: 'meter',
			hue: 'click',
			caption: 'Click',
			gauge: true,
		})
		expect(meter.style.png64).toBeUndefined()
	})
})

describe('preset tables', () => {
	it('ships every category with the planned counts', () => {
		const counts: Record<string, number> = {}
		for (const p of PRESET_DEFS) counts[p.category] = (counts[p.category] ?? 0) + 1
		expect(counts).toEqual({
			transport: 10,
			pad: 16,
			click: 5,
			mixer: 6,
			views: 6,
			rotary: 12,
			feedback_view: 65,
			feedback_action: 14,
		})
		expect(PRESET_CATEGORIES.map((c) => c.id).sort()).toEqual(Object.keys(counts).sort())
	})

	it('every preset section has a display name', () => {
		for (const p of PRESET_DEFS) expect(PRESET_SECTION_NAMES[`${p.category}:${p.section}`], p.id).toBeDefined()
	})

	it('references existing actions and feedbacks with known options', () => {
		const refs = (p: (typeof PRESET_DEFS)[number]): PresetActionRef[] => [
			...(p.press ?? []),
			...(p.rotateLeft ?? []),
			...(p.rotateRight ?? []),
		]
		for (const p of PRESET_DEFS) {
			for (const r of refs(p)) expect(ACTION_BY_ID.has(r.actionId), `${p.id} → ${r.actionId}`).toBe(true)
			for (const f of p.feedbacks ?? []) {
				for (const c of [f, ...(f.and ?? [])]) {
					const def = FEEDBACK_BY_ID.get(c.feedbackId)
					expect(def, `${p.id} → ${c.feedbackId}`).toBeDefined()
					expect(def?.match, `${p.id} → ${c.feedbackId} is boolean`).not.toBe('value')
					for (const key of Object.keys(c.options ?? {}))
						expect(def?.option, `${p.id} ${c.feedbackId}.${key}`).toBe(key)
				}
			}
			for (const lv of p.localVariables ?? []) {
				if (lv.kind === 'feedback') expect(FEEDBACK_BY_ID.get(lv.feedbackId)?.match, p.id).toBe('value')
			}
		}
	})

	it('view-only presets have no press action', () => {
		for (const p of PRESET_DEFS.filter((x) => x.category === 'feedback_view')) {
			expect(p.press ?? [], p.id).toEqual([])
		}
	})

	it('rotary presets bind both directions', () => {
		for (const p of PRESET_DEFS.filter((x) => x.category === 'rotary')) {
			expect(p.rotateLeft?.length, p.id).toBeGreaterThan(0)
			expect(p.rotateRight?.length, p.id).toBeGreaterThan(0)
		}
	})

	it('templated presets declare the template variable as a simple local', () => {
		for (const p of PRESET_DEFS.filter((x) => x.template)) {
			const lv = p.localVariables?.find((v) => v.name === p.template!.variable)
			expect(lv?.kind, p.id).toBe('simple')
		}
	})

	it('module variables referenced in look text exist', () => {
		const ids = new Set(VARIABLE_DEFS.map((v) => v.id))
		const text = JSON.stringify(PRESET_DEFS)
		for (const m of text.matchAll(/\$\(northworks-sustain:([a-z0-9_]+)\)/g)) expect(ids.has(m[1]), m[1]).toBe(true)
	})
})
