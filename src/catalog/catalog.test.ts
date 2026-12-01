import { describe, expect, it } from 'vitest'
import { ACTION_DEFS } from './actions.js'
import { buildCatalog, catalogJson } from './build.js'
import { KNOWN_OSC_ADDRESS_SET } from './constants.js'
import { CATALOG_FEEDBACK_DEFS, FEEDBACK_DEFS } from './feedbacks.js'
import { PRESET_DEFS } from './presets.js'
import { VARIABLE_DEFS } from './variables.js'

describe('buildCatalog', () => {
	it('is stable for a pinned version', () => {
		expect(catalogJson('0.0.0-test')).toBe(catalogJson('0.0.0-test'))
	})

	it('uses schemaVersion 1 and module id', () => {
		const cat = buildCatalog('1.2.3')
		expect(cat.schemaVersion).toBe(1)
		expect(cat.moduleId).toBe('northworks-sustain')
		expect(cat.moduleVersion).toBe('1.2.3')
		expect(cat.minCompanionVersion).toBe('4.0.0')
	})

	it('has unique action / feedback / variable / preset ids', () => {
		const uniq = (ids: string[]) => new Set(ids).size === ids.length
		expect(uniq(ACTION_DEFS.map((a) => a.id))).toBe(true)
		expect(uniq(FEEDBACK_DEFS.map((f) => f.id))).toBe(true)
		expect(uniq(VARIABLE_DEFS.map((v) => v.id))).toBe(true)
		expect(uniq(PRESET_DEFS.map((p) => p.id))).toBe(true)
	})

	it('every action oscAddress is a known sustain address', () => {
		for (const a of ACTION_DEFS) {
			expect(KNOWN_OSC_ADDRESS_SET.has(a.oscAddress), a.oscAddress).toBe(true)
		}
	})

	it('excludes local feedbacks from the catalog', () => {
		expect(FEEDBACK_DEFS.some((f) => f.local)).toBe(true)
		expect(CATALOG_FEEDBACK_DEFS.some((f) => f.local)).toBe(false)
		const cat = buildCatalog('0.0.0')
		expect(cat.feedbacks.find((f) => f.id === 'section_cursor_differs')).toBeUndefined()
	})

	it('every preset references existing action and catalog feedback ids', () => {
		const actionIds = new Set(ACTION_DEFS.map((a) => a.id))
		const feedbackIds = new Set(CATALOG_FEEDBACK_DEFS.map((f) => f.id))
		const localIds = new Set(FEEDBACK_DEFS.filter((f) => f.local).map((f) => f.id))
		for (const p of PRESET_DEFS) {
			for (const id of p.actionIds) {
				expect(actionIds.has(id), `preset ${p.id} action ${id}`).toBe(true)
			}
			for (const id of p.feedbackIds) {
				expect(feedbackIds.has(id), `preset ${p.id} feedback ${id}`).toBe(true)
			}
			for (const id of p.localFeedbackIds ?? []) {
				expect(localIds.has(id), `preset ${p.id} local feedback ${id}`).toBe(true)
			}
		}
	})

	it('marks dial rotate on chooser browse actions', () => {
		expect(ACTION_DEFS.find((a) => a.id === 'song_focus_prev')?.rotate).toBe('left')
		expect(ACTION_DEFS.find((a) => a.id === 'song_focus_next')?.rotate).toBe('right')
		expect(ACTION_DEFS.find((a) => a.id === 'section_focus_prev')?.rotate).toBe('left')
		expect(ACTION_DEFS.find((a) => a.id === 'pad_pending_next')?.rotate).toBe('right')
	})
})
