import {
	DB_FLOOR,
	GAIN_MAX,
	JUMP_TIMING_LABELS,
	LIVE_VIEW_LABELS,
	STEM_ROLE_LABELS,
	type JumpTiming,
	type LiveView,
	type StemRole,
} from './catalog/constants.js'
import type { MidiLastSent } from './state.js'

/** Linear (peak or gain) → dB, clamped to the meter floor. */
export function linearToDb(linear: number): number {
	if (!Number.isFinite(linear) || linear <= 0) return DB_FLOOR
	return Math.max(DB_FLOOR, 20 * Math.log10(linear))
}

export function dbToLinear(db: number): number {
	if (db <= DB_FLOOR) return 0
	return 10 ** (db / 20)
}

/** Meter value for gauges: whole dBFS, −60 = silent. */
export function meterDb(peak: number | undefined): number {
	return Math.round(linearToDb(peak ?? 0))
}

/** Fader readout, e.g. `0.0`, `-3.5`, `-inf`. */
export function gainDbLabel(gain: number | undefined): string {
	if (gain == null || !Number.isFinite(gain)) return ''
	if (gain <= dbToLinear(DB_FLOOR)) return '-inf'
	const db = 20 * Math.log10(gain)
	const rounded = Math.round(db * 10) / 10
	return (Object.is(rounded, -0) ? 0 : rounded).toFixed(1)
}

/** One encoder detent on a linear fader, in dB, clamped to sustain's gain range. */
export function stepGain(current: number, stepDb: number): number {
	const start = current > dbToLinear(DB_FLOOR) ? 20 * Math.log10(current) : DB_FLOOR
	const next = start + stepDb
	if (next <= DB_FLOOR) return 0
	return Math.min(GAIN_MAX, dbToLinear(next))
}

export function jumpLabel(timing: string | null | undefined): string {
	if (!timing) return ''
	return JUMP_TIMING_LABELS[timing as JumpTiming] ?? timing
}

export function viewLabel(view: string | null | undefined): string {
	if (!view) return ''
	return LIVE_VIEW_LABELS[view as LiveView] ?? view
}

export function roleLabel(role: string | null | undefined): string {
	if (!role) return ''
	return STEM_ROLE_LABELS[role as StemRole] ?? role
}

/** `82 · 4/4`, skipping missing parts. */
export function bpmSig(bpm: number | null | undefined, sig: string | null | undefined): string {
	return [bpm != null ? String(bpm) : '', sig ?? ''].filter(Boolean).join(' · ')
}

/**
 * Section LCD line: 1-based index and type/name (`2 · verse`).
 * sustain’s `*Name` fields are the section type (verse, chorus, …).
 */
export function sectionLabel(index: number | null | undefined, name: string | null | undefined): string {
	const n = index && index > 0 ? String(index) : ''
	const type = name?.trim() ?? ''
	return [n, type].filter(Boolean).join(' · ')
}

/** `82 BPM · C · 4/4`, skipping missing parts. */
export function songMeta(
	bpm: number | null | undefined,
	key: string | null | undefined,
	sig: string | null | undefined,
): string {
	return [bpm != null ? `${bpm} BPM` : '', key ?? '', sig ?? ''].filter(Boolean).join(' · ')
}

/** Newest entry in `midi.lastSent`. */
export function latestMidi(lastSent: readonly MidiLastSent[]): MidiLastSent | null {
	let best: MidiLastSent | null = null
	for (const m of lastSent) if (!best || m.atMs > best.atMs) best = m
	return best
}

const MIDI_TYPE_LABEL: Record<MidiLastSent['messageType'], string> = { program: 'PC', cc: 'CC', note: 'Note' }

export function midiMessageLabel(m: MidiLastSent | null): string {
	if (!m) return ''
	return `${MIDI_TYPE_LABEL[m.messageType] ?? m.messageType} ${m.value}`
}

export function boolString(v: boolean): string {
	return v ? 'true' : 'false'
}
