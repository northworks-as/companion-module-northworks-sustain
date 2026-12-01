import type { CompanionStaticUpgradeScript } from '@companion-module/base'
import type { ModuleConfig } from './config.js'

/** sustain replaced `/sustain/transport/go` with `/sustain/transport/start`. */
export const renameTransportGo: CompanionStaticUpgradeScript<ModuleConfig> = (_context, props) => {
	const updatedActions = props.actions.filter((a) => a.actionId === 'transport_go')
	for (const action of updatedActions) action.actionId = 'transport_start'
	return { updatedConfig: null, updatedActions, updatedFeedbacks: [] }
}

export const UpgradeScripts: CompanionStaticUpgradeScript<ModuleConfig>[] = [renameTransportGo]
