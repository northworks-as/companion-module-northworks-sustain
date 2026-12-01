import { describe, expect, it } from 'vitest'
import { ACTION_BY_ID } from './actions.js'
import { argsForAction } from './osc-args.js'

describe('argsForAction', () => {
	it('sends nothing for fire-only actions', () => {
		expect(argsForAction(ACTION_BY_ID.get('transport_go')!)).toEqual([])
	})

	it('uses fixed tempo delta from the def', () => {
		expect(argsForAction(ACTION_BY_ID.get('tempo_nudge_up')!)).toEqual([1])
		expect(argsForAction(ACTION_BY_ID.get('tempo_nudge_down')!)).toEqual([-1])
	})

	it('mute mode sends 0/1 or omits', () => {
		const mute = ACTION_BY_ID.get('tracks_mute')!
		expect(argsForAction(mute, { mode: 'toggle' })).toEqual([])
		expect(argsForAction(mute, { mode: 'mute' })).toEqual([1])
		expect(argsForAction(mute, { mode: 'unmute' })).toEqual([0])
	})

	it('parses song target as int or string', () => {
		const focus = ACTION_BY_ID.get('song_focus')!
		expect(argsForAction(focus, { target: '3' })).toEqual([3])
		expect(argsForAction(focus, { target: 'abc-id' })).toEqual(['abc-id'])
	})

	it('section cue includes ordinal when 1–6', () => {
		const cue = ACTION_BY_ID.get('section_cue')!
		expect(argsForAction(cue, { type: 'chorus', ordinal: 0 })).toEqual(['chorus'])
		expect(argsForAction(cue, { type: 'chorus', ordinal: 2 })).toEqual(['chorus', 2])
	})

	it('clamps pad EQ value', () => {
		const eq = ACTION_BY_ID.get('pad_eq_eqLfGain')!
		expect(argsForAction(eq, { value: 1.5 })).toEqual([1])
		expect(argsForAction(eq, { value: -0.2 })).toEqual([0])
	})
})
