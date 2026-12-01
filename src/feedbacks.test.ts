import { describe, expect, it } from 'vitest'
import { feedbackValue } from './feedbacks.js'
import { EMPTY_STATE } from './state.js'

describe('feedbackValue', () => {
	it('reads topic fields', () => {
		const state = {
			...EMPTY_STATE,
			transport: { ...EMPTY_STATE.transport, playing: true },
			mixer: { ...EMPTY_STATE.mixer, guideMuted: true },
		}
		expect(feedbackValue(state, 'playing', 'transport.playing')).toBe(true)
		expect(feedbackValue(state, 'guide_muted', 'mixer.guideMuted')).toBe(true)
	})

	it('computes section cursor amber locally', () => {
		const state = {
			...EMPTY_STATE,
			sections: { ...EMPTY_STATE.sections, current: 1, cursor: 3 },
		}
		expect(feedbackValue(state, 'section_cursor_differs', 'sections.cursor')).toBe(true)
		expect(
			feedbackValue(
				{ ...state, sections: { ...state.sections, cursor: 1 } },
				'section_cursor_differs',
				'sections.cursor',
			),
		).toBe(false)
		expect(
			feedbackValue(
				{ ...state, sections: { ...state.sections, cursor: 0 } },
				'section_cursor_differs',
				'sections.cursor',
			),
		).toBe(false)
	})
})
