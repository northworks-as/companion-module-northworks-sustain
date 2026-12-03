import type {
	CompanionFeedbackDefinitions,
	CompanionOptionValues,
	JsonValue,
	SomeCompanionFeedbackInputField,
} from '@companion-module/base'
import {
	JUMP_ALTS,
	JUMP_TIMING_LABELS,
	JUMP_TIMINGS,
	LIVE_VIEWS,
	LIVE_VIEW_LABELS,
	PAD_KEYS,
	STEM_ROLES,
} from './catalog/constants.js'
import { FEEDBACK_DEFS } from './catalog/feedbacks.js'
import type { FeedbackDef, FeedbackOptionId } from './catalog/types.js'
import { gainDbLabel, meterDb, roleLabel } from './format.js'
import type ModuleInstance from './main.js'
import type { SustainState, SustainTopic } from './state.js'

export type FeedbacksSchema = {
	[K in (typeof FEEDBACK_DEFS)[number]['id']]: {
		type: 'boolean' | 'value'
		options: CompanionOptionValues
	}
}

/** How long `midi_sent_flash` stays true after a new message. */
export const MIDI_FLASH_MS = 400

/** Module-side state a few local feedbacks need beyond ControlStatus. */
export type FeedbackRuntime = { midiFlashUntil: number; now: number }

const DEFAULT_RUNTIME: FeedbackRuntime = { midiFlashUntil: 0, now: 0 }

const OPTION_DEFAULTS: Record<FeedbackOptionId, string> = {
	timing: 'any',
	alt: 'bar',
	key: 'C',
	role: STEM_ROLES[0],
	view: LIVE_VIEWS[0],
}

function optionField(id: FeedbackOptionId): SomeCompanionFeedbackInputField {
	switch (id) {
		case 'timing':
			return {
				type: 'dropdown',
				id,
				label: 'Timing',
				default: OPTION_DEFAULTS.timing,
				choices: [
					{ id: 'any', label: 'Any' },
					{ id: 'alt', label: 'Second Jump button (bar / beat / now)' },
					...JUMP_TIMINGS.map((t) => ({ id: t, label: JUMP_TIMING_LABELS[t] })),
				],
			}
		case 'alt':
			return {
				type: 'dropdown',
				id,
				label: 'Second Jump',
				default: OPTION_DEFAULTS.alt,
				choices: JUMP_ALTS.map((t) => ({ id: t, label: JUMP_TIMING_LABELS[t] })),
			}
		case 'key':
			return {
				type: 'dropdown',
				id,
				label: 'Key',
				default: OPTION_DEFAULTS.key,
				choices: PAD_KEYS.map((k) => ({ id: k, label: k })),
			}
		case 'role':
			return {
				type: 'dropdown',
				id,
				label: 'Stem type',
				default: OPTION_DEFAULTS.role,
				choices: STEM_ROLES.map((r) => ({ id: r, label: roleLabel(r) })),
			}
		case 'view':
			return {
				type: 'dropdown',
				id,
				label: 'View',
				default: OPTION_DEFAULTS.view,
				choices: LIVE_VIEWS.map((v) => ({ id: v, label: LIVE_VIEW_LABELS[v] })),
			}
	}
}

/** Read a `topic.field` dot-path. */
export function readField(state: SustainState, topicField: string): unknown {
	const [topic, field] = topicField.split('.')
	if (!topic || !field) return undefined
	const block = state[topic as SustainTopic] as Record<string, unknown> | undefined
	return block && typeof block === 'object' ? block[field] : undefined
}

function optionValue(def: FeedbackDef, options: CompanionOptionValues): string {
	if (!def.option) return ''
	const raw = options[def.option]
	return typeof raw === 'string' && raw !== ''
		? raw
		: typeof raw === 'number'
			? String(raw)
			: OPTION_DEFAULTS[def.option]
}

function truthy(value: unknown): boolean {
	return Array.isArray(value) ? value.length > 0 : Boolean(value)
}

function localBoolean(state: SustainState, id: string, runtime: FeedbackRuntime): boolean {
	switch (id) {
		case 'focus_play_differs':
			return (
				state.transport.playing &&
				state.transport.playingRow > 0 &&
				state.transport.playingRow !== state.transport.focused
			)
		case 'section_current_active':
			// No-track / no-sections songs leave current at 0 (sustain stops
			// track transport). Also require a non-empty Live label so we never
			// promote empty section chrome into the large dial value slots.
			return state.sections.current > 0 && Boolean(state.sections.currentLabel?.trim())
		case 'section_cursor_differs':
			return state.sections.cursor > 0 && state.sections.cursor !== state.sections.current
		case 'section_cursor_active':
			return state.sections.cursor > 0
		case 'section_cursor_is_cued':
			return state.sections.cursor > 0 && state.sections.cued > 0 && state.sections.cursor === state.sections.cued
		case 'midi_sent_flash':
			return runtime.now < runtime.midiFlashUntil
		case 'api_ok':
			return state.session.connected && state.session.apiVersion === 1
		default:
			return false
	}
}

/** Boolean feedback result. */
export function feedbackValue(
	state: SustainState,
	def: FeedbackDef,
	options: CompanionOptionValues = {},
	runtime: FeedbackRuntime = DEFAULT_RUNTIME,
): boolean {
	const match = def.match ?? 'truthy'
	if (match === 'local') return localBoolean(state, def.id, runtime)
	const value = readField(state, def.topicField)
	const opt = optionValue(def, options)
	switch (match) {
		case 'truthy':
			return truthy(value)
		case 'equals':
			if (def.option === 'timing' && opt === 'any') return value != null
			if (def.option === 'timing' && opt === 'alt') return (JUMP_ALTS as readonly unknown[]).includes(value)
			return value === opt
		case 'record':
			return Boolean(value && typeof value === 'object' && (value as Record<string, unknown>)[opt])
		case 'value':
			return false
	}
}

/** Value feedback result (preset local variables: gauges and labels). */
export function feedbackValueOf(state: SustainState, def: FeedbackDef, options: CompanionOptionValues = {}): JsonValue {
	const role = optionValue(def, options)
	switch (def.id) {
		case 'role_level':
			return meterDb(state.levels.roles[role])
		case 'role_gain':
			return gainDbLabel(state.mixer.roleGain[role] ?? 1)
		case 'role_label':
			return roleLabel(role)
		default:
			return null
	}
}

/** Feedback ids to re-check when these topics change. */
export function feedbacksForTopics(topics: readonly SustainTopic[]): string[] {
	const changed = new Set<string>(topics)
	return FEEDBACK_DEFS.filter((def) => {
		const topic = def.topicField.split('.')[0]
		return changed.has(topic) || (def.deps ?? []).some((d) => changed.has(d))
	}).map((def) => def.id)
}

export function UpdateFeedbacks(self: ModuleInstance): void {
	const defs: CompanionFeedbackDefinitions<FeedbacksSchema> = {}
	for (const def of FEEDBACK_DEFS) {
		const options = def.option ? [optionField(def.option)] : []
		if (def.match === 'value') {
			defs[def.id] = {
				type: 'value',
				name: def.name,
				description: def.description,
				options,
				callback: (event) => feedbackValueOf(self.state, def, event.options),
			}
			continue
		}
		defs[def.id] = {
			type: 'boolean',
			name: def.name,
			description: def.description,
			defaultStyle: def.defaultStyle
				? { bgcolor: def.defaultStyle.bgcolor, color: def.defaultStyle.color }
				: { bgcolor: 0xffffff, color: 0x000000 },
			options,
			callback: (event) =>
				feedbackValue(self.state, def, event.options, { midiFlashUntil: self.midiFlashUntil, now: Date.now() }),
		}
	}
	self.setFeedbackDefinitions(defs)
}
