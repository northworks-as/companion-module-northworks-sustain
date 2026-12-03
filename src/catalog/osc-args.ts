import type { CompanionOptionValues } from '@companion-module/base'
import { dbToLinear, stepGain } from '../format.js'
import { EMPTY_STATE, type SustainState } from '../state.js'
import { GAIN_MAX, JUMP_ALTS, JUMP_TIMINGS, LIVE_VIEWS, STEM_ROLES } from './constants.js'
import type { ActionDef } from './types.js'

function asString(value: unknown, fallback: string): string {
	if (typeof value === 'string') return value
	if (typeof value === 'number' || typeof value === 'boolean') return String(value)
	return fallback
}

function asNumber(value: unknown, fallback: number): number {
	if (typeof value === 'number' && Number.isFinite(value)) return value
	if (typeof value === 'string' && value.trim() !== '') {
		const n = Number(value)
		if (Number.isFinite(n)) return n
	}
	return fallback
}

function oneOf<T extends string>(allowed: readonly T[], value: unknown, fallback: T): T {
	const s = asString(value, fallback)
	return (allowed as readonly string[]).includes(s) ? (s as T) : fallback
}

function muteArgs(mode: string): unknown[] {
	if (mode === 'mute') return [1]
	if (mode === 'unmute') return [0]
	return []
}

/** Read a numeric `topic.field` from status (gain steps). */
function readNumber(state: SustainState, path: string | undefined, fallback: number): number {
	if (!path) return fallback
	const [topic, field] = path.split('.')
	const block = state[topic as keyof SustainState] as Record<string, unknown> | undefined
	const v = block?.[field ?? '']
	return typeof v === 'number' && Number.isFinite(v) ? v : fallback
}

function clampGain(gain: number): number {
	return Math.min(GAIN_MAX, Math.max(0, gain))
}

/**
 * Build OSC args for an action from its def + Companion option values.
 * Step / “current” sends read the latest status so the wire stays absolute.
 */
export function argsForAction(
	def: ActionDef,
	opts: CompanionOptionValues = {},
	state: SustainState = EMPTY_STATE,
): unknown[] {
	switch (def.send) {
		case 'none':
			return []
		case 'fixed_delta': {
			const delta = asNumber(opts.delta ?? def.options?.delta, 0)
			return [Math.trunc(delta)]
		}
		case 'mute':
			return muteArgs(asString(opts.mode, 'toggle'))
		case 'song_target': {
			const raw = asString(opts.target, '').trim()
			if (!raw) return []
			const asInt = Number.parseInt(raw, 10)
			if (String(asInt) === raw && asInt > 0) return [asInt]
			return [raw]
		}
		case 'section_cue': {
			const type = asString(opts.type, 'verse')
			const ordinal = asNumber(opts.ordinal, 0)
			if (Number.isInteger(ordinal) && ordinal >= 1 && ordinal <= 6) {
				return [type, ordinal]
			}
			return [type]
		}
		case 'section_index': {
			const index = asNumber(opts.index, 1)
			return [Math.max(1, Math.trunc(index))]
		}
		case 'pad_key':
			return [asString(opts.key, 'C')]
		case 'pad_eq_value': {
			const value = asNumber(opts.value, 0)
			return [Math.min(1, Math.max(0, value))]
		}
		case 'view':
			return [oneOf(LIVE_VIEWS, opts.view, 'workspace')]
		case 'view_step': {
			const step = Math.trunc(asNumber(opts.step ?? def.options?.step, 1))
			// No setlist → only Workspace + Players (sustain `availableLiveViews`).
			// With a setlist, walk the full picker order; org feature flags are not
			// on the wire, so performance/monitor may still be clamped by sustain.
			const views: readonly (typeof LIVE_VIEWS)[number][] =
				state.setlist.id == null ? ['workspace', 'session'] : LIVE_VIEWS
			const current = views.indexOf(state.view.view as (typeof LIVE_VIEWS)[number])
			const from = current < 0 ? 0 : current
			const next = (((from + step) % views.length) + views.length) % views.length
			return [views[next]]
		}
		case 'jump_timing':
			return [oneOf(JUMP_TIMINGS, opts.timing ?? def.options?.timing, 'section')]
		case 'jump_alt':
			return [oneOf(JUMP_ALTS, opts.alt, 'bar')]
		case 'jump_alt_current':
			return [oneOf(JUMP_ALTS, state.jump.alt, 'bar')]
		case 'gain_db':
			return [clampGain(dbToLinear(asNumber(opts.db, 0)))]
		case 'gain_step': {
			const step = asNumber(opts.step ?? def.options?.step, 0)
			return [stepGain(readNumber(state, def.stateField, 1), step)]
		}
		case 'role_mute':
			return [oneOf(STEM_ROLES, opts.role, 'drums'), ...muteArgs(asString(opts.mode, 'toggle'))]
		case 'role_gain_db':
			return [oneOf(STEM_ROLES, opts.role, 'drums'), clampGain(dbToLinear(asNumber(opts.db, 0)))]
		case 'role_gain_step': {
			const role = oneOf(STEM_ROLES, opts.role, 'drums')
			const step = asNumber(opts.step ?? def.options?.step, 0)
			const current = state.mixer.roleGain[role]
			return [role, stepGain(typeof current === 'number' ? current : 1, step)]
		}
		default:
			return []
	}
}
