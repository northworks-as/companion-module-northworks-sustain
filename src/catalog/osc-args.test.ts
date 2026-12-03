import { describe, expect, it } from 'vitest'
import { EMPTY_STATE, type SustainState } from '../state.js'
import { ACTION_BY_ID } from './actions.js'
import { GAIN_MAX } from './constants.js'
import { argsForAction } from './osc-args.js'

const action = (id: string) => {
	const def = ACTION_BY_ID.get(id)
	if (!def) throw new Error(`no action ${id}`)
	return def
}

const withState = (patch: Partial<{ [K in keyof SustainState]: Partial<SustainState[K]> }>): SustainState => {
	const out = structuredClone(EMPTY_STATE) as Record<string, unknown>
	for (const [k, v] of Object.entries(patch)) out[k] = { ...(out[k] as object), ...v }
	return out as SustainState
}

describe('argsForAction', () => {
	it('sends nothing for fire-only actions', () => {
		expect(argsForAction(action('transport_start'))).toEqual([])
	})

	it('second Jump fires /sustain/jump with the remembered timing', () => {
		expect(action('jump_alt_fire').oscAddress).toBe('/sustain/jump')
		expect(argsForAction(action('jump_alt_fire'), {}, withState({ jump: { alt: 'now' } }))).toEqual(['now'])
	})

	it('uses fixed tempo delta from the def', () => {
		expect(argsForAction(action('tempo_nudge_up'))).toEqual([1])
		expect(argsForAction(action('tempo_nudge_down'))).toEqual([-1])
	})

	it('mute mode sends 0/1 or omits', () => {
		const mute = action('tracks_mute')
		expect(argsForAction(mute, { mode: 'toggle' })).toEqual([])
		expect(argsForAction(mute, { mode: 'mute' })).toEqual([1])
		expect(argsForAction(mute, { mode: 'unmute' })).toEqual([0])
	})

	it('parses song target as int or string', () => {
		const focus = action('song_focus')
		expect(argsForAction(focus, { target: '3' })).toEqual([3])
		expect(argsForAction(focus, { target: 'abc-id' })).toEqual(['abc-id'])
	})

	it('section cue includes ordinal when 1–6', () => {
		const cue = action('section_cue')
		expect(argsForAction(cue, { type: 'chorus', ordinal: 0 })).toEqual(['chorus'])
		expect(argsForAction(cue, { type: 'chorus', ordinal: 2 })).toEqual(['chorus', 2])
	})

	it('clamps pad EQ value', () => {
		const eq = action('pad_eq_eqLfGain')
		expect(argsForAction(eq, { value: 1.5 })).toEqual([1])
		expect(argsForAction(eq, { value: -0.2 })).toEqual([0])
	})

	it('jump sends a timing; fixed jumps use their own', () => {
		expect(argsForAction(action('jump'), { timing: 'beat' })).toEqual(['beat'])
		expect(argsForAction(action('jump'), { timing: 'nope' })).toEqual(['section'])
		expect(argsForAction(action('jump_section'))).toEqual(['section'])
		expect(argsForAction(action('jump_bar'))).toEqual(['bar'])
		expect(argsForAction(action('jump_beat'))).toEqual(['beat'])
		expect(argsForAction(action('jump_now'))).toEqual(['now'])
	})

	it('jump/alt sets a timing', () => {
		expect(argsForAction(action('jump_alt_set'), { alt: 'now' })).toEqual(['now'])
		expect(argsForAction(action('jump_alt_set'), { alt: 'section' })).toEqual(['bar'])
	})

	it('gain in dB goes out linear and clamped', () => {
		const gain = action('tracks_gain')
		expect(argsForAction(gain, { db: 0 })).toEqual([1])
		expect(argsForAction(gain, { db: -60 })).toEqual([0])
		expect((argsForAction(gain, { db: 20 })[0] as number) - GAIN_MAX).toBeCloseTo(0)
		expect(argsForAction(gain, { db: -6 })[0]).toBeCloseTo(0.501, 3)
	})

	it('gain steps read the current fader from status', () => {
		const up = action('mixer_click_gain_up')
		const down = action('mixer_click_gain_down')
		const state = withState({ mixer: { clickGain: 0.5 } })
		const db = (lin: number) => 20 * Math.log10(lin)
		expect(db(argsForAction(up, {}, state)[0] as number)).toBeCloseTo(db(0.5) + 1, 5)
		expect(db(argsForAction(down, {}, state)[0] as number)).toBeCloseTo(db(0.5) - 1, 5)
		expect(argsForAction(up, {}, withState({ mixer: { clickGain: GAIN_MAX } }))[0]).toBeCloseTo(GAIN_MAX)
		expect(argsForAction(up, {}, withState({ mixer: { clickGain: 0 } }))[0]).toBeCloseTo(10 ** (-59 / 20))
	})

	it('stem-type actions send the role first', () => {
		expect(argsForAction(action('tracks_role_mute'), { role: 'bass', mode: 'mute' })).toEqual(['bass', 1])
		expect(argsForAction(action('tracks_role_mute'), { role: 'bass' })).toEqual(['bass'])
		expect(argsForAction(action('tracks_role_mute'), { role: 'kazoo' })).toEqual(['drums'])
		expect(argsForAction(action('tracks_role_gain'), { role: 'keys', db: 0 })).toEqual(['keys', 1])
		const state = withState({ mixer: { roleGain: { keys: 1 } } })
		const [role, gain] = argsForAction(action('tracks_role_gain_up'), { role: 'keys' }, state) as [string, number]
		expect(role).toBe('keys')
		expect(20 * Math.log10(gain)).toBeCloseTo(1, 5)
	})

	it('view steps cycle picker order when a setlist is open', () => {
		const open = withState({ setlist: { id: 's1' }, view: { view: 'workspace' } })
		expect(argsForAction(action('view_next'), {}, open)).toEqual(['performance'])
		expect(argsForAction(action('view_prev'), {}, open)).toEqual(['click'])
		expect(
			argsForAction(action('view_next'), {}, withState({ setlist: { id: 's1' }, view: { view: 'performance' } })),
		).toEqual(['session'])
		expect(
			argsForAction(action('view_next'), {}, withState({ setlist: { id: 's1' }, view: { view: 'click' } })),
		).toEqual(['workspace'])
	})

	it('view steps only Workspace ↔ Players with no setlist', () => {
		expect(argsForAction(action('view_next'), {}, withState({ view: { view: 'workspace' } }))).toEqual(['session'])
		expect(argsForAction(action('view_next'), {}, withState({ view: { view: 'session' } }))).toEqual(['workspace'])
		expect(argsForAction(action('view_prev'), {}, withState({ view: { view: 'workspace' } }))).toEqual(['session'])
	})
})
