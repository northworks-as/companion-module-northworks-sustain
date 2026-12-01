/** Mirrored from sustain control-intent / musical-fields (apiVersion 1). Do not invent. */

export const PAD_KEYS = ['C', 'C#', 'D', 'D#', 'E', 'F', 'F#', 'G', 'G#', 'A', 'A#', 'B'] as const
export type PadKey = (typeof PAD_KEYS)[number]

export const EQ_PARAMS = [
	'eqLfFreq',
	'eqLfGain',
	'eqLmFreq',
	'eqLmGain',
	'eqLmWidth',
	'eqHmFreq',
	'eqHmGain',
	'eqHmWidth',
	'eqHfFreq',
	'eqHfGain',
] as const
export type EqParam = (typeof EQ_PARAMS)[number]

export const EQ_PARAM_LABELS: Record<EqParam, string> = {
	eqLfFreq: 'LF Freq',
	eqLfGain: 'LF Gain',
	eqLmFreq: 'LM Freq',
	eqLmGain: 'LM Gain',
	eqLmWidth: 'LM Width',
	eqHmFreq: 'HM Freq',
	eqHmGain: 'HM Gain',
	eqHmWidth: 'HM Width',
	eqHfFreq: 'HF Freq',
	eqHfGain: 'HF Gain',
}

export const LIVE_VIEWS = ['workspace', 'session', 'click', 'pad', 'performance', 'monitor'] as const
export type LiveView = (typeof LIVE_VIEWS)[number]

/** Cueable section types (count-in excluded) — sustain CONTROL_CUEABLE_SECTION_TYPES. */
export const CUEABLE_SECTION_TYPES = [
	'intro',
	'verse',
	'pre-chorus',
	'chorus',
	'post-chorus',
	'bridge',
	'instrumental',
	'interlude',
	'solo',
	'breakdown',
	'build',
	'tag',
	'vamp',
	'turnaround',
	'outro',
	'ending',
] as const

/**
 * Command + session addresses the module may send.
 * Keep in sync with sustain OSC_COMMAND_ADDRESSES + OSC_SESSION_ADDRESSES.
 */
export const KNOWN_OSC_ADDRESSES = [
	'/sustain/transport/go',
	'/sustain/transport/stop',
	'/sustain/transport/toggle',
	'/sustain/transport/startstop',
	'/sustain/transport/next',
	'/sustain/transport/prev',
	'/sustain/song/focus',
	'/sustain/song/start',
	'/sustain/song/focus/next',
	'/sustain/song/focus/prev',
	'/sustain/section/cue',
	'/sustain/section/cue/index',
	'/sustain/section/focus',
	'/sustain/section/focus/next',
	'/sustain/section/focus/prev',
	'/sustain/section/commit',
	'/sustain/loop/toggle',
	'/sustain/pad/key',
	'/sustain/pad/pending',
	'/sustain/pad/pending/next',
	'/sustain/pad/pending/prev',
	'/sustain/pad/commit',
	'/sustain/pad/toggle',
	...EQ_PARAMS.map((p) => `/sustain/pad/eq/${p}`),
	'/sustain/click/toggle',
	'/sustain/tempo/nudge',
	'/sustain/tempo/tap',
	'/sustain/accents/toggle',
	'/sustain/mixer/click/mute',
	'/sustain/mixer/pad/mute',
	'/sustain/mixer/master/mute',
	'/sustain/tracks/mute',
	'/sustain/tracks/guide/mute',
	'/sustain/tracks/play',
	'/sustain/view',
	'/sustain/mixer/panel/toggle',
	'/sustain/sidepane/toggle',
	'/sustain/connect',
	'/sustain/subscribe',
	'/sustain/unsubscribe',
	'/sustain/ping',
	'/sustain/version',
	'/sustain/state',
] as const

export const KNOWN_OSC_ADDRESS_SET = new Set<string>(KNOWN_OSC_ADDRESSES)
