import { describe, expect, it } from 'vitest'
import { PENDING_MS, rememberSent, withPending, type PendingValues } from './actions.js'
import { ACTION_BY_ID } from './catalog/actions.js'
import { argsForAction } from './catalog/osc-args.js'
import { EMPTY_STATE } from './state.js'
import { variableValues } from './variables.js'

describe('relative actions between status echoes', () => {
	it('accumulates fast gain detents before sustain echoes', () => {
		const up = ACTION_BY_ID.get('tracks_gain_up')!
		const pending: PendingValues = new Map()
		let sent = 0
		for (let i = 0; i < 3; i++) {
			const args = argsForAction(up, {}, withPending(EMPTY_STATE, pending, 1000))
			rememberSent(up, args, pending, 1000)
			sent = args[0] as number
		}
		expect(20 * Math.log10(sent)).toBeCloseTo(3, 5)
	})

	it('accumulates stem-type detents per role', () => {
		const down = ACTION_BY_ID.get('tracks_role_gain_down')!
		const pending: PendingValues = new Map()
		for (let i = 0; i < 2; i++) {
			const args = argsForAction(down, { role: 'bass' }, withPending(EMPTY_STATE, pending, 0))
			rememberSent(down, args, pending, 0)
		}
		const state = withPending(EMPTY_STATE, pending, 0)
		expect(20 * Math.log10(state.mixer.roleGain.bass)).toBeCloseTo(-2, 5)
	})

	it('steps views from the last sent view', () => {
		const next = ACTION_BY_ID.get('view_next')!
		const pending: PendingValues = new Map()
		const open = { ...EMPTY_STATE, setlist: { ...EMPTY_STATE.setlist, id: 's1' } }
		const first = argsForAction(next, {}, withPending(open, pending, 0))
		expect(first).toEqual(['performance'])
		rememberSent(next, first, pending, 0)
		expect(argsForAction(next, {}, withPending(open, pending, 0))).toEqual(['session'])
	})

	it('pending view steps expose Players and Performance labels before echo', () => {
		const next = ACTION_BY_ID.get('view_next')!
		const pending: PendingValues = new Map()
		const open = { ...EMPTY_STATE, setlist: { ...EMPTY_STATE.setlist, id: 's1' } }

		const toPerformance = argsForAction(next, {}, withPending(open, pending, 0))
		rememberSent(next, toPerformance, pending, 0)
		expect(variableValues(withPending(open, pending, 0)).view_label).toBe('Performance')

		const toPlayers = argsForAction(next, {}, withPending(open, pending, 0))
		rememberSent(next, toPlayers, pending, 0)
		expect(toPlayers).toEqual(['session'])
		expect(variableValues(withPending(open, pending, 0)).view_label).toBe('Players')
	})

	it('drops pending values once stale', () => {
		const pending: PendingValues = new Map([['mixer.tracksGain', { value: 0.1, at: 0 }]])
		expect(withPending(EMPTY_STATE, pending, PENDING_MS + 1).mixer.tracksGain).toBe(1)
		expect(pending.size).toBe(0)
	})
})
