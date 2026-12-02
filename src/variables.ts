import { MIXER_BUSES, STEM_ROLES, roleVariableSuffix, type MixerBus } from './catalog/constants.js'
import { VARIABLE_DEFS } from './catalog/variables.js'
import {
	bpmSig,
	boolString,
	gainDbLabel,
	jumpLabel,
	latestMidi,
	meterDb,
	midiMessageLabel,
	sectionLabel,
	songMeta,
	viewLabel,
} from './format.js'
import type ModuleInstance from './main.js'
import type { SustainState } from './state.js'

export type VariablesSchema = Record<string, string>

type VariableReader = (state: SustainState) => string

const num = (n: number | null | undefined): string => (n ? String(n) : '')
const opt = (n: number | null | undefined): string => (n != null ? String(n) : '')

const BUS_FIELDS: Record<MixerBus, { muted: keyof SustainState['mixer']; gain: keyof SustainState['mixer'] }> = {
	click: { muted: 'clickMuted', gain: 'clickGain' },
	pad: { muted: 'padMuted', gain: 'padGain' },
	master: { muted: 'masterMuted', gain: 'masterGain' },
	tracks: { muted: 'tracksMuted', gain: 'tracksGain' },
	guide: { muted: 'guideMuted', gain: 'guideGain' },
}

const STATIC_READERS: Record<string, VariableReader> = {
	song_title: (s) => s.song.title ?? '',
	song_index: (s) => num(s.song.index),
	song_bpm: (s) => opt(s.song.bpm),
	song_key: (s) => s.song.key ?? '',
	song_sig: (s) => s.song.sig ?? '',
	song_bpm_sig: (s) => bpmSig(s.song.bpm, s.song.sig),
	song_meta: (s) => songMeta(s.song.bpm, s.song.key, s.song.sig),
	playing_row: (s) => String(s.playing.row || 0),
	playing_title: (s) => s.playing.title ?? '',
	playing_bpm: (s) => opt(s.playing.bpm),
	playing_key: (s) => s.playing.key ?? '',
	playing_sig: (s) => s.playing.sig ?? '',
	playing_bpm_sig: (s) => bpmSig(s.playing.bpm, s.playing.sig),
	playing_meta: (s) => songMeta(s.playing.bpm, s.playing.key, s.playing.sig),
	setlist_name: (s) => s.setlist.name ?? '',
	setlist_song_count: (s) => num(s.setlist.songCount),
	playing: (s) => boolString(s.transport.playing),
	focused_row: (s) => String(s.transport.focused || 0),
	start_advances: (s) => boolString(s.transport.startAdvances),
	armed: (s) => boolString(s.armed.armed),
	armed_reason: (s) => s.armed.reason ?? '',
	jump_waiting: (s) => s.jump.waitingTiming ?? '',
	jump_waiting_label: (s) => jumpLabel(s.jump.waitingTiming),
	jump_alt: (s) => s.jump.alt,
	jump_alt_label: (s) => jumpLabel(s.jump.alt),
	jump_countdown: (s) => s.jump.countdownLabel ?? '',
	jump_countdown_bars: (s) => opt(s.jump.countdownBars),
	jump_countdown_beats: (s) => opt(s.jump.countdownBeats),
	section_current_name: (s) => s.sections.currentName ?? '',
	section_current_index: (s) => String(s.sections.current || 0),
	section_current_label: (s) => sectionLabel(s.sections.current, s.sections.currentName),
	section_cursor_name: (s) => s.sections.cursorName ?? '',
	section_cursor_index: (s) => String(s.sections.cursor || 0),
	section_cursor_label: (s) => sectionLabel(s.sections.cursor, s.sections.cursorName),
	section_cued_name: (s) => s.sections.cuedName ?? '',
	section_cued_index: (s) => String(s.sections.cued || 0),
	section_cued_label: (s) => sectionLabel(s.sections.cued, s.sections.cuedName),
	loop: (s) => boolString(s.sections.loop),
	pad_sounding: (s) => s.pad.sounding ?? '',
	pad_pending: (s) => s.pad.pending ?? '',
	pad_pair: (s) => {
		const sounding = s.pad.sounding ?? '—'
		return s.pad.pendingDiffers && s.pad.pending ? `${sounding} → ${s.pad.pending}` : (s.pad.sounding ?? '')
	},
	pad_running: (s) => boolString(s.pad.running),
	pad_pending_differs: (s) => boolString(s.pad.pendingDiffers),
	click_running: (s) => boolString(s.click.running),
	click_bpm: (s) => opt(s.click.bpm),
	accents: (s) => boolString(s.click.accents),
	view: (s) => s.view.view ?? '',
	view_label: (s) => viewLabel(s.view.view),
	mixer_open: (s) => boolString(s.view.mixerOpen),
	sidepane_open: (s) => boolString(s.view.sidepaneOpen),
	midi_inputs: (s) => s.midi.inputs.map((d) => d.name).join(', '),
	midi_outputs: (s) => s.midi.outputs.map((d) => d.name).join(', '),
	midi_in_count: (s) => String(s.midi.inputs.length),
	midi_out_count: (s) => String(s.midi.outputs.length),
	midi_last_patch: (s) => latestMidi(s.midi.lastSent)?.patchName ?? '',
	midi_last_message: (s) => midiMessageLabel(latestMidi(s.midi.lastSent)),
	subscriber_count: (s) => String(s.armed.subscriberCount ?? 0),
	api_version: (s) => opt(s.session.apiVersion),
	sustain_version: (s) => s.session.version ?? '',
	connected: (s) => boolString(s.session.connected),
}

function generatedReaders(): Record<string, VariableReader> {
	const out: Record<string, VariableReader> = {}
	for (const bus of MIXER_BUSES) {
		const f = BUS_FIELDS[bus]
		out[`${bus}_muted`] = (s) => boolString(Boolean(s.mixer[f.muted]))
		out[`gain_${bus}`] = (s) => gainDbLabel(s.mixer[f.gain] as number)
		out[`level_${bus}`] = (s) => String(meterDb(s.levels[bus]))
	}
	for (const role of STEM_ROLES) {
		const suffix = roleVariableSuffix(role)
		out[`role_muted_${suffix}`] = (s) => boolString(Boolean(s.mixer.roleMuted[role]))
		out[`gain_role_${suffix}`] = (s) => gainDbLabel(s.mixer.roleGain[role] ?? 1)
		out[`level_role_${suffix}`] = (s) => String(meterDb(s.levels.roles[role]))
	}
	return out
}

/** One getter per variable id — tests assert this covers VARIABLE_DEFS exactly. */
export const VARIABLE_READERS: Readonly<Record<string, VariableReader>> = { ...STATIC_READERS, ...generatedReaders() }

export function variableValues(state: SustainState): Record<string, string> {
	const values: Record<string, string> = {}
	for (const v of VARIABLE_DEFS) values[v.id] = VARIABLE_READERS[v.id]?.(state) ?? ''
	return values
}

export function UpdateVariableDefinitions(self: ModuleInstance): void {
	const defs: Record<string, { name: string }> = {}
	for (const v of VARIABLE_DEFS) defs[v.id] = { name: v.name }
	self.setVariableDefinitions(defs)
}

/** Push only the values that changed since the last call (levels arrive at up to 10 Hz). */
export function ApplyVariables(self: ModuleInstance, state: SustainState): void {
	const next = variableValues(state)
	const changed: Record<string, string> = {}
	for (const [id, value] of Object.entries(next)) {
		if (self.lastVariableValues[id] !== value) changed[id] = value
	}
	self.lastVariableValues = next
	if (Object.keys(changed).length > 0) self.setVariableValues(changed)
}
