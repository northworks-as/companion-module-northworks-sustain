import { describe, expect, it } from 'vitest'
import { EMPTY_STATE, mergeTopic } from './state.js'

describe('mergeTopic', () => {
	it('merges a known topic shallowly', () => {
		const next = mergeTopic(EMPTY_STATE, 'transport', { playing: true, focused: 2 })
		expect(next.transport.playing).toBe(true)
		expect(next.transport.focused).toBe(2)
		expect(next.transport.playingRow).toBe(0)
		expect(next).not.toBe(EMPTY_STATE)
	})

	it('ignores unknown topics', () => {
		const next = mergeTopic(EMPTY_STATE, 'nope', { x: 1 })
		expect(next).toBe(EMPTY_STATE)
	})

	it('ignores non-object payloads', () => {
		expect(mergeTopic(EMPTY_STATE, 'pad', null)).toBe(EMPTY_STATE)
		expect(mergeTopic(EMPTY_STATE, 'pad', 'x')).toBe(EMPTY_STATE)
	})
})
