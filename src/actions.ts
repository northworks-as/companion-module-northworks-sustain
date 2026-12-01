import type {
	CompanionActionDefinitions,
	CompanionOptionValues,
	SomeCompanionActionInputField,
} from '@companion-module/base'
import { ACTION_DEFS } from './catalog/actions.js'
import { CUEABLE_SECTION_TYPES, LIVE_VIEWS, PAD_KEYS } from './catalog/constants.js'
import { argsForAction } from './catalog/osc-args.js'
import type { ActionDef } from './catalog/types.js'
import type ModuleInstance from './main.js'

export type ActionsSchema = {
	[K in (typeof ACTION_DEFS)[number]['id']]: { options: CompanionOptionValues }
}

function optionFields(def: ActionDef): SomeCompanionActionInputField[] {
	switch (def.send) {
		case 'mute':
			return [
				{
					type: 'dropdown',
					id: 'mode',
					label: 'Mode',
					default: 'toggle',
					choices: [
						{ id: 'toggle', label: 'Toggle' },
						{ id: 'mute', label: 'Mute (on)' },
						{ id: 'unmute', label: 'Unmute (off)' },
					],
				},
			]
		case 'fixed_delta':
			if (def.options?.delta != null) return []
			return [
				{
					type: 'number',
					id: 'delta',
					label: 'Delta (BPM)',
					default: 1,
					min: -50,
					max: 50,
				},
			]
		case 'song_target':
			return [
				{
					type: 'textinput',
					id: 'target',
					label: 'Index (1-based) or song id',
					default: '1',
				},
			]
		case 'section_cue':
			return [
				{
					type: 'dropdown',
					id: 'type',
					label: 'Section type',
					default: 'verse',
					choices: CUEABLE_SECTION_TYPES.map((t) => ({ id: t, label: t })),
				},
				{
					type: 'number',
					id: 'ordinal',
					label: 'Ordinal (1–6, 0 = first match)',
					default: 0,
					min: 0,
					max: 6,
				},
			]
		case 'section_index':
			return [
				{
					type: 'number',
					id: 'index',
					label: 'Index (1-based)',
					default: 1,
					min: 1,
					max: 999,
				},
			]
		case 'pad_key':
			return [
				{
					type: 'dropdown',
					id: 'key',
					label: 'Key',
					default: 'C',
					choices: PAD_KEYS.map((k) => ({ id: k, label: k })),
				},
			]
		case 'pad_eq_value':
			return [
				{
					type: 'number',
					id: 'value',
					label: 'Value (0…1)',
					default: 0.5,
					min: 0,
					max: 1,
					step: 0.01,
					range: true,
				},
			]
		case 'view':
			return [
				{
					type: 'dropdown',
					id: 'view',
					label: 'View',
					default: 'workspace',
					choices: LIVE_VIEWS.map((v) => ({ id: v, label: v })),
				},
			]
		default:
			return []
	}
}

function defaultOptions(def: ActionDef): CompanionOptionValues {
	const fields = optionFields(def)
	const out: CompanionOptionValues = { ...(def.options ?? {}) }
	for (const f of fields) {
		if (!('default' in f) || f.default === undefined || out[f.id] !== undefined) continue
		const value = f.default
		if (typeof value === 'string' || typeof value === 'number' || typeof value === 'boolean') {
			out[f.id] = value
		}
	}
	return out
}

export function UpdateActions(self: ModuleInstance): void {
	const defs: CompanionActionDefinitions<ActionsSchema> = {}
	for (const def of ACTION_DEFS) {
		defs[def.id] = {
			name: def.name,
			description: def.description,
			options: optionFields(def),
			callback: async (event) => {
				const opts = { ...defaultOptions(def), ...event.options }
				await self.client?.send(def.oscAddress, argsForAction(def, opts))
			},
		}
	}
	self.setActionDefinitions(defs)
}
