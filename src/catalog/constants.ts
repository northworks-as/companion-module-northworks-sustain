/** Mirrored from sustain control-intent / control-status / jump-timing (apiVersion 1). Do not invent. */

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

/**
 * Shift+Tab / ViewPicker cycle order (sustain `LIVE_VIEW_IDS`).
 * Membership matches `CONTROL_LIVE_VIEWS` / `/sustain/view`; order is UI-only.
 * Feature-flagged views (`performance`, `monitor`) may be clamped client-side
 * when their org gates are off — status then echoes the resolved view.
 */
export const LIVE_VIEWS = ['workspace', 'performance', 'session', 'monitor', 'pad', 'click'] as const
export type LiveView = (typeof LIVE_VIEWS)[number]

/** sustain ViewPicker labels (`session` reads “Players” in the app). */
export const LIVE_VIEW_LABELS: Record<LiveView, string> = {
	workspace: 'Workspace',
	performance: 'Performance',
	session: 'Players',
	monitor: 'Monitor',
	pad: 'Pad',
	click: 'Click',
}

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

/** sustain `jumpTimingSchema`. */
export const JUMP_TIMINGS = ['section', 'bar', 'beat', 'now'] as const
export type JumpTiming = (typeof JUMP_TIMINGS)[number]

/** sustain `jumpAltSchema` — the second Jump button. */
export const JUMP_ALTS = ['bar', 'beat', 'now'] as const
export type JumpAlt = (typeof JUMP_ALTS)[number]

/** sustain JUMP_TIMING_META labels. */
export const JUMP_TIMING_LABELS: Record<JumpTiming, string> = {
	section: 'Queue',
	bar: 'Next bar',
	beat: 'Next beat',
	now: 'Now',
}

/** sustain CONTROL_STEM_ROLES — roles `/sustain/tracks/role/mute|gain` accept. */
export const STEM_ROLES = [
	'drums',
	'percussion',
	'bass',
	'piano',
	'keys',
	'synth',
	'fx',
	'electric-guitar',
	'acoustic-guitar',
	'vocals',
	'backing-vocals',
	'strings',
	'other',
	'reference',
] as const
export type StemRole = (typeof STEM_ROLES)[number]

/** sustain STEM_ROLE_LABEL for the Companion-addressable roles. */
export const STEM_ROLE_LABELS: Record<StemRole, string> = {
	drums: 'Drums',
	percussion: 'Percussion',
	bass: 'Bass',
	piano: 'Piano',
	keys: 'Keys',
	synth: 'Synth',
	fx: 'FX',
	'electric-guitar': 'Electric guitar',
	'acoustic-guitar': 'Acoustic guitar',
	vocals: 'Vocals',
	'backing-vocals': 'Backing vocals',
	strings: 'Strings',
	other: 'Other',
	reference: 'Reference',
}

/** Companion variable ids allow `_`, not `-`. */
export function roleVariableSuffix(role: StemRole): string {
	return role.replace(/-/g, '_')
}

/** Mixer buses with a dedicated mute + gain address. */
export const MIXER_BUSES = ['click', 'pad', 'master', 'tracks', 'guide'] as const
export type MixerBus = (typeof MIXER_BUSES)[number]

export const MIXER_BUS_LABELS: Record<MixerBus, string> = {
	click: 'Click',
	pad: 'Pad',
	master: 'Master',
	tracks: 'Tracks',
	guide: 'Guide',
}

/** sustain CONTROL_GAIN_MAX: linear gain ceiling (+6 dB). */
export const GAIN_MAX = 10 ** (6 / 20)
/** Meter / encoder floor; quieter reads as silent. */
export const DB_FLOOR = -60

/**
 * Command + session addresses the module may send.
 * Keep in sync with sustain OSC_COMMAND_ADDRESSES + OSC_SESSION_ADDRESSES.
 */
export const KNOWN_OSC_ADDRESSES = [
	'/sustain/transport/start',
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
	'/sustain/jump',
	'/sustain/jump/alt',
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
	'/sustain/tracks/role/mute',
	'/sustain/mixer/click/gain',
	'/sustain/mixer/pad/gain',
	'/sustain/mixer/master/gain',
	'/sustain/tracks/gain',
	'/sustain/tracks/guide/gain',
	'/sustain/tracks/role/gain',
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
