import { describe, expect, it } from 'vitest'
import { EMPTY_STATE, changedTopics, mergeTopic } from './state.js'

describe('mergeTopic', () => {
	it('merges a known topic shallowly', () => {
		const next = mergeTopic(EMPTY_STATE, 'transport', { playing: true, focused: 2 })
		expect(next.transport.playing).toBe(true)
		expect(next.transport.focused).toBe(2)
		expect(next.transport.playingRow).toBe(0)
		expect(next).not.toBe(EMPTY_STATE)
	})

	it('merges the new topics', () => {
		const next = mergeTopic(EMPTY_STATE, 'levels', { tracks: 0.5, roles: { bass: 0.2 } })
		expect(next.levels.tracks).toBe(0.5)
		expect(next.levels.roles).toEqual({ bass: 0.2 })
		expect(mergeTopic(EMPTY_STATE, 'jump', { waitingTiming: 'bar' }).jump.waitingTiming).toBe('bar')
	})

	it('ignores unknown and module-local topics', () => {
		expect(mergeTopic(EMPTY_STATE, 'nope', { x: 1 })).toBe(EMPTY_STATE)
		expect(mergeTopic(EMPTY_STATE, 'session', { connected: true })).toBe(EMPTY_STATE)
	})

	it('ignores non-object payloads', () => {
		expect(mergeTopic(EMPTY_STATE, 'pad', null)).toBe(EMPTY_STATE)
		expect(mergeTopic(EMPTY_STATE, 'pad', 'x')).toBe(EMPTY_STATE)
		expect(mergeTopic(EMPTY_STATE, 'pad', [1])).toBe(EMPTY_STATE)
	})
})

describe('changedTopics', () => {
	it('lists topics whose content changed', () => {
		const next = mergeTopic(EMPTY_STATE, 'transport', { playing: true })
		expect(changedTopics(EMPTY_STATE, next)).toEqual(['transport'])
		expect(changedTopics(next, mergeTopic(next, 'transport', { playing: true }))).toEqual([])
	})
})
