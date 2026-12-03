import type {
	CompanionActionDefinitions,
	CompanionOptionValues,
	SomeCompanionActionInputField,
} from '@companion-module/base'
import { ACTION_DEFS } from './catalog/actions.js'
import {
	CUEABLE_SECTION_TYPES,
	JUMP_ALTS,
	JUMP_TIMING_LABELS,
	JUMP_TIMINGS,
	LIVE_VIEWS,
	LIVE_VIEW_LABELS,
	PAD_KEYS,
	STEM_ROLES,
} from './catalog/constants.js'
import { argsForAction } from './catalog/osc-args.js'
import type { ActionDef } from './catalog/types.js'
import { roleLabel } from './format.js'
import type ModuleInstance from './main.js'
import type { SustainState } from './state.js'
import { ApplyVariables } from './variables.js'

export type ActionsSchema = {
	[K in (typeof ACTION_DEFS)[number]['id']]: { options: CompanionOptionValues }
}

const MUTE_MODE: SomeCompanionActionInputField = {
	type: 'dropdown',
	id: 'mode',
	label: 'Mode',
	default: 'toggle',
	choices: [
		{ id: 'toggle', label: 'Toggle' },
		{ id: 'mute', label: 'Mute (on)' },
		{ id: 'unmute', label: 'Unmute (off)' },
	],
}

const ROLE: SomeCompanionActionInputField = {
	type: 'dropdown',
	id: 'role',
	label: 'Stem type',
	default: STEM_ROLES[0],
	choices: STEM_ROLES.map((r) => ({ id: r, label: roleLabel(r) })),
}

const GAIN_DB: SomeCompanionActionInputField = {
	type: 'number',
	id: 'db',
	label: 'Gain (dB, −60 = off, max +6)',
	default: 0,
	min: -60,
	max: 6,
	step: 0.5,
}

function stepField(label: string, fallback: number): SomeCompanionActionInputField {
	return { type: 'number', id: 'step', label, default: fallback, min: -12, max: 12, step: 0.5 }
}

function optionFields(def: ActionDef): SomeCompanionActionInputField[] {
	switch (def.send) {
		case 'mute':
			return [MUTE_MODE]
		case 'fixed_delta':
			if (def.options?.delta != null) return []
			return [{ type: 'number', id: 'delta', label: 'Delta (BPM)', default: 1, min: -50, max: 50 }]
		case 'song_target':
			return [{ type: 'textinput', id: 'target', label: 'Index (1-based) or song id', default: '1' }]
		case 'section_cue':
			return [
				{
					type: 'dropdown',
					id: 'type',
					label: 'Section type',
					default: 'verse',
					choices: CUEABLE_SECTION_TYPES.map((t) => ({ id: t, label: t })),
				},
				{ type: 'number', id: 'ordinal', label: 'Ordinal (1–6, 0 = first match)', default: 0, min: 0, max: 6 },
			]
		case 'section_index':
			return [{ type: 'number', id: 'index', label: 'Index (1-based)', default: 1, min: 1, max: 999 }]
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
				{ type: 'number', id: 'value', label: 'Value (0…1)', default: 0.5, min: 0, max: 1, step: 0.01, range: true },
			]
		case 'view':
			return [
				{
					type: 'dropdown',
					id: 'view',
					label: 'View',
					default: 'workspace',
					choices: LIVE_VIEWS.map((v) => ({ id: v, label: LIVE_VIEW_LABELS[v] })),
				},
			]
		case 'view_step':
			if (def.options?.step != null) return []
			return [{ type: 'number', id: 'step', label: 'Step (views)', default: 1, min: -5, max: 5 }]
		case 'jump_timing':
			if (def.options?.timing != null) return []
			return [
				{
					type: 'dropdown',
					id: 'timing',
					label: 'Timing',
					default: 'section',
					choices: JUMP_TIMINGS.map((t) => ({ id: t, label: JUMP_TIMING_LABELS[t] })),
				},
			]
		case 'jump_alt':
			return [
				{
					type: 'dropdown',
					id: 'alt',
					label: 'Second Jump timing',
					default: 'bar',
					choices: JUMP_ALTS.map((t) => ({ id: t, label: JUMP_TIMING_LABELS[t] })),
				},
			]
		case 'gain_db':
			return [GAIN_DB]
		case 'gain_step':
			return def.options?.step != null ? [] : [stepField('Step (dB)', 1)]
		case 'role_mute':
			return [ROLE, MUTE_MODE]
		case 'role_gain_db':
			return [ROLE, GAIN_DB]
		case 'role_gain_step':
			return def.options?.step != null ? [ROLE] : [ROLE, stepField('Step (dB)', 1)]
		default:
			return []
	}
}

export function defaultOptions(def: ActionDef): CompanionOptionValues {
	const out: CompanionOptionValues = { ...(def.options ?? {}) }
	for (const f of optionFields(def)) {
		if (!('default' in f) || f.default === undefined || out[f.id] !== undefined) continue
		const value = f.default
		if (typeof value === 'string' || typeof value === 'number' || typeof value === 'boolean') out[f.id] = value
	}
	return out
}

/** How long a sent absolute value outranks the (not yet echoed) status. */
export const PENDING_MS = 500

/** Last absolute values sent by relative actions, keyed `topic.field` or `mixer.roleGain.<role>`. */
export type PendingValues = Map<string, { value: number | string; at: number }>

/** Status with fresh pending values applied, so fast encoder detents accumulate. */
export function withPending(state: SustainState, pending: PendingValues, now = Date.now()): SustainState {
	let out = state
	for (const [key, { value, at }] of pending) {
		if (now - at > PENDING_MS) {
			pending.delete(key)
			continue
		}
		const [topic, field, sub] = key.split('.') as [keyof SustainState, string, string | undefined]
		const block = out[topic] as Record<string, unknown>
		const next = sub
			? { ...block, [field]: { ...(block[field] as Record<string, unknown>), [sub]: value } }
			: { ...block, [field]: value }
		out = { ...out, [topic]: next }
	}
	return out
}

/** Record what a relative action just sent. */
export function rememberSent(def: ActionDef, args: unknown[], pending: PendingValues, now = Date.now()): void {
	if (def.send === 'gain_step' && def.stateField && typeof args[0] === 'number') {
		pending.set(def.stateField, { value: args[0], at: now })
	} else if (def.send === 'role_gain_step' && typeof args[0] === 'string' && typeof args[1] === 'number') {
		pending.set(`mixer.roleGain.${args[0]}`, { value: args[1], at: now })
	} else if (def.send === 'view_step' && typeof args[0] === 'string') {
		pending.set('view.view', { value: args[0], at: now })
	}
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
				const args = argsForAction(def, opts, withPending(self.state, self.pending))
				rememberSent(def, args, self.pending)
				// Paint encoder LCD from the value we just sent (view labels, gains)
				// before sustain echoes — otherwise fast detents skip Players /
				// Performance on the Stream Deck+ strip.
				if (self.pending.size > 0) {
					ApplyVariables(self, withPending(self.state, self.pending))
				}
				await self.client?.send(def.oscAddress, args)
			},
		}
	}
	self.setActionDefinitions(defs)
}
