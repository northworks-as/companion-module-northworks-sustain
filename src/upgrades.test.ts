import type { CompanionMigrationAction } from '@companion-module/base'
import { describe, expect, it } from 'vitest'
import { ACTION_BY_ID } from './catalog/actions.js'
import { ensureMuteModeToggle, renameTransportGo } from './upgrades.js'

describe('renameTransportGo', () => {
	it('moves transport_go buttons to transport_start', () => {
		const go = { id: '1', controlId: 'c', actionId: 'transport_go', options: {} } as unknown as CompanionMigrationAction
		const stop = {
			id: '2',
			controlId: 'c',
			actionId: 'transport_stop',
			options: {},
		} as unknown as CompanionMigrationAction
		const result = renameTransportGo(
			{ currentConfig: {} as never },
			{ config: null, secrets: null, actions: [go, stop], feedbacks: [] },
		)
		expect(result.updatedActions.map((a) => a.actionId)).toEqual(['transport_start'])
		expect(ACTION_BY_ID.has('transport_start')).toBe(true)
		expect(stop.actionId).toBe('transport_stop')
	})
})

describe('ensureMuteModeToggle', () => {
	it('fills missing mute mode with toggle and leaves set modes alone', () => {
		const missing = {
			id: '1',
			controlId: 'c',
			actionId: 'mixer_click_mute',
			options: {},
		} as unknown as CompanionMigrationAction
		const set = {
			id: '2',
			controlId: 'c',
			actionId: 'tracks_mute',
			options: { mode: 'mute' },
		} as unknown as CompanionMigrationAction
		const other = {
			id: '3',
			controlId: 'c',
			actionId: 'transport_start',
			options: {},
		} as unknown as CompanionMigrationAction
		const result = ensureMuteModeToggle(
			{ currentConfig: {} as never },
			{ config: null, secrets: null, actions: [missing, set, other], feedbacks: [] },
		)
		expect(result.updatedActions).toEqual([missing])
		expect(missing.options.mode).toEqual({ isExpression: false, value: 'toggle' })
		expect(set.options.mode).toBe('mute')
	})
})
