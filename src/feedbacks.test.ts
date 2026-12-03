import { describe, expect, it } from 'vitest'
import { FEEDBACK_BY_ID } from './catalog/feedbacks.js'
import { feedbackValue, feedbackValueOf, feedbacksForTopics } from './feedbacks.js'
import { EMPTY_STATE, type SustainState } from './state.js'

const def = (id: string) => {
	const d = FEEDBACK_BY_ID.get(id)
	if (!d) throw new Error(`no feedback ${id}`)
	return d
}

const withState = (patch: Partial<{ [K in keyof SustainState]: Partial<SustainState[K]> }>): SustainState => {
	const out = structuredClone(EMPTY_STATE) as Record<string, unknown>
	for (const [k, v] of Object.entries(patch)) out[k] = { ...(out[k] as object), ...v }
	return out as SustainState
}

describe('feedbackValue', () => {
	it('reads topic fields', () => {
		const state = withState({ transport: { playing: true }, mixer: { guideMuted: true } })
		expect(feedbackValue(state, def('playing'))).toBe(true)
		expect(feedbackValue(state, def('guide_muted'))).toBe(true)
		expect(feedbackValue(EMPTY_STATE, def('playing'))).toBe(false)
	})

	it('treats arrays as truthy only when non-empty', () => {
		expect(feedbackValue(EMPTY_STATE, def('midi_inputs_any'))).toBe(false)
		const state = withState({ midi: { inputs: [{ id: 'a', name: 'Pad', open: true }] } })
		expect(feedbackValue(state, def('midi_inputs_any'))).toBe(true)
	})

	it('matches jump timing by option, any, and the second button', () => {
		const waiting = withState({ jump: { waitingTiming: 'beat' } })
		expect(feedbackValue(waiting, def('jump_waiting'), { timing: 'beat' })).toBe(true)
		expect(feedbackValue(waiting, def('jump_waiting'), { timing: 'bar' })).toBe(false)
		expect(feedbackValue(waiting, def('jump_waiting'), { timing: 'any' })).toBe(true)
		expect(feedbackValue(waiting, def('jump_waiting'), { timing: 'alt' })).toBe(true)
		const queued = withState({ jump: { waitingTiming: 'section' } })
		expect(feedbackValue(queued, def('jump_waiting'), { timing: 'alt' })).toBe(false)
		expect(feedbackValue(EMPTY_STATE, def('jump_waiting'), { timing: 'any' })).toBe(false)
		expect(feedbackValue(withState({ jump: { alt: 'now' } }), def('jump_alt'), { alt: 'now' })).toBe(true)
	})

	it('matches pad keys, views and stem roles', () => {
		const state = withState({
			pad: { sounding: 'F#' },
			view: { view: 'click' },
			mixer: { roleMuted: { bass: true } },
		})
		expect(feedbackValue(state, def('pad_key_sounding'), { key: 'F#' })).toBe(true)
		expect(feedbackValue(state, def('pad_key_sounding'), { key: 'F' })).toBe(false)
		expect(feedbackValue(state, def('view_active'), { view: 'click' })).toBe(true)
		expect(feedbackValue(state, def('role_muted'), { role: 'bass' })).toBe(true)
		expect(feedbackValue(state, def('role_muted'), { role: 'drums' })).toBe(false)
	})

	it('computes section cursor amber locally', () => {
		const state = withState({ sections: { current: 1, cursor: 3 } })
		expect(feedbackValue(state, def('section_cursor_differs'))).toBe(true)
		expect(feedbackValue(withState({ sections: { current: 1, cursor: 1 } }), def('section_cursor_differs'))).toBe(false)
		expect(feedbackValue(withState({ sections: { current: 1, cursor: 0 } }), def('section_cursor_differs'))).toBe(false)
		expect(
			feedbackValue(withState({ sections: { current: 2, currentLabel: 'Verse 2' } }), def('section_current_active')),
		).toBe(true)
		// No-track songs: sustain stops track transport → current stays 0.
		expect(feedbackValue(withState({ sections: { current: 0 } }), def('section_current_active'))).toBe(false)
		// Index without a Live label must not unlock section chrome (empty large slots).
		expect(
			feedbackValue(withState({ sections: { current: 1, currentLabel: '' } }), def('section_current_active')),
		).toBe(false)
		expect(
			feedbackValue(withState({ sections: { current: 1, currentLabel: '   ' } }), def('section_current_active')),
		).toBe(false)
		expect(
			feedbackValue(withState({ sections: { current: 1, currentLabel: null } }), def('section_current_active')),
		).toBe(false)
		expect(feedbackValue(withState({ sections: { cursor: 2 } }), def('section_cursor_active'))).toBe(true)
		expect(feedbackValue(withState({ sections: { cursor: 0 } }), def('section_cursor_active'))).toBe(false)
		expect(feedbackValue(withState({ sections: { cursor: 3, cued: 3 } }), def('section_cursor_is_cued'))).toBe(true)
		expect(feedbackValue(withState({ sections: { cursor: 3, cued: 2 } }), def('section_cursor_is_cued'))).toBe(false)
		expect(feedbackValue(withState({ sections: { cursor: 0, cued: 2 } }), def('section_cursor_is_cued'))).toBe(false)
	})

	it('flags focused ≠ playing only while playing', () => {
		const d = def('focus_play_differs')
		expect(feedbackValue(withState({ transport: { playing: true, playingRow: 2, focused: 4 } }), d)).toBe(true)
		expect(feedbackValue(withState({ transport: { playing: true, playingRow: 2, focused: 2 } }), d)).toBe(false)
		expect(feedbackValue(withState({ transport: { playing: false, playingRow: 2, focused: 4 } }), d)).toBe(false)
	})

	it('api_ok needs a connection and apiVersion 1', () => {
		expect(feedbackValue(withState({ session: { connected: true, apiVersion: 1 } }), def('api_ok'))).toBe(true)
		expect(feedbackValue(withState({ session: { connected: true, apiVersion: 2 } }), def('api_ok'))).toBe(false)
		expect(feedbackValue(withState({ session: { connected: false, apiVersion: 1 } }), def('api_ok'))).toBe(false)
	})

	it('midi flash follows the runtime window', () => {
		expect(feedbackValue(EMPTY_STATE, def('midi_sent_flash'), {}, { midiFlashUntil: 1000, now: 900 })).toBe(true)
		expect(feedbackValue(EMPTY_STATE, def('midi_sent_flash'), {}, { midiFlashUntil: 1000, now: 1001 })).toBe(false)
	})
})

describe('feedbackValueOf', () => {
	it('returns stem-type meter dB, gain text and label', () => {
		const state = withState({ levels: { roles: { bass: 0.5 } }, mixer: { roleGain: { bass: 0.5 } } })
		expect(feedbackValueOf(state, def('role_level'), { role: 'bass' })).toBe(-6)
		expect(feedbackValueOf(state, def('role_level'), { role: 'drums' })).toBe(-60)
		expect(feedbackValueOf(state, def('role_gain'), { role: 'bass' })).toBe('-6.0')
		expect(feedbackValueOf(state, def('role_gain'), { role: 'drums' })).toBe('0.0')
		expect(feedbackValueOf(state, def('role_label'), { role: 'backing-vocals' })).toBe('Backing vocals')
	})
})

describe('feedbacksForTopics', () => {
	it('re-checks only feedbacks reading a changed topic', () => {
		const ids = feedbacksForTopics(['levels'])
		expect(ids).toContain('role_level')
		expect(ids).not.toContain('playing')
		expect(feedbacksForTopics(['session'])).toEqual(['api_ok'])
	})
})
