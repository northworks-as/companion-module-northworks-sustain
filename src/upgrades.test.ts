import type { CompanionMigrationAction } from '@companion-module/base'
import { describe, expect, it } from 'vitest'
import { ACTION_BY_ID } from './catalog/actions.js'
import { renameTransportGo } from './upgrades.js'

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
