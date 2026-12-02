import type { CompanionStaticUpgradeScript } from '@companion-module/base'
import type { ModuleConfig } from './config.js'

const MUTE_ACTION_IDS = new Set([
	'mixer_click_mute',
	'mixer_pad_mute',
	'mixer_master_mute',
	'tracks_mute',
	'tracks_guide_mute',
	'tracks_role_mute',
])

/** sustain replaced `/sustain/transport/go` with `/sustain/transport/start`. */
export const renameTransportGo: CompanionStaticUpgradeScript<ModuleConfig> = (_context, props) => {
	const updatedActions = props.actions.filter((a) => a.actionId === 'transport_go')
	for (const action of updatedActions) action.actionId = 'transport_start'
	return { updatedConfig: null, updatedActions, updatedFeedbacks: [] }
}

/**
 * Mute presets used to omit `mode`; Companion 5.1 then rejects the press
 * (“Value is not in the list of choices”) and never sends OSC.
 */
export const ensureMuteModeToggle: CompanionStaticUpgradeScript<ModuleConfig> = (_context, props) => {
	const updatedActions = props.actions.filter((a) => MUTE_ACTION_IDS.has(a.actionId) && a.options.mode == null)
	for (const action of updatedActions) {
		action.options.mode = { isExpression: false, value: 'toggle' }
	}
	return { updatedConfig: null, updatedActions, updatedFeedbacks: [] }
}

export const UpgradeScripts: CompanionStaticUpgradeScript<ModuleConfig>[] = [renameTransportGo, ensureMuteModeToggle]
