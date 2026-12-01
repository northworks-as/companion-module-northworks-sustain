import type { CompanionOptionValues } from '@companion-module/base'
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

/** Build OSC args for an action from its def + Companion option values. */
export function argsForAction(def: ActionDef, opts: CompanionOptionValues = {}): unknown[] {
	switch (def.send) {
		case 'none':
			return []
		case 'fixed_delta': {
			const delta = asNumber(opts.delta ?? def.options?.delta, 0)
			return [Math.trunc(delta)]
		}
		case 'mute': {
			const mode = asString(opts.mode, 'toggle')
			if (mode === 'mute') return [1]
			if (mode === 'unmute') return [0]
			return []
		}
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
		case 'pad_key': {
			return [asString(opts.key, 'C')]
		}
		case 'pad_eq_value':
		case 'float_value': {
			const value = asNumber(opts.value, 0)
			const clamped = Math.min(1, Math.max(0, value))
			return [clamped]
		}
		case 'view': {
			return [asString(opts.view, 'workspace')]
		}
		default:
			return []
	}
}
