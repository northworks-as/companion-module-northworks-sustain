import { MIXER_BUSES, MIXER_BUS_LABELS, STEM_ROLES, STEM_ROLE_LABELS, roleVariableSuffix } from './constants.js'
import type { CatalogGroup, VariableDef } from './types.js'

function v(id: string, name: string, description: string, sample: string, group: CatalogGroup): VariableDef {
	return { id, name, description, sample, group }
}

const busVariables: VariableDef[] = MIXER_BUSES.flatMap((bus) => {
	const label = MIXER_BUS_LABELS[bus]
	return [
		v(`${bus}_muted`, `${label} muted`, `true/false when ${label.toLowerCase()} is muted.`, 'false', 'mixer'),
		v(`gain_${bus}`, `${label} gain (dB)`, `${label} fader gain in dB (1 decimal, -inf when off).`, '0.0', 'mixer'),
		v(
			`level_${bus}`,
			`${label} level (dBFS)`,
			`${label} post-fader peak in whole dBFS (−60 = silent).`,
			'-18',
			'mixer',
		),
	]
})

const roleVariables: VariableDef[] = STEM_ROLES.flatMap((role) => {
	const s = roleVariableSuffix(role)
	const label = STEM_ROLE_LABELS[role]
	return [
		v(`role_muted_${s}`, `${label} muted`, `true/false when ${label.toLowerCase()} stems are muted.`, 'false', 'mixer'),
		v(`gain_role_${s}`, `${label} gain (dB)`, `${label} stem gain in dB.`, '0.0', 'mixer'),
		v(
			`level_role_${s}`,
			`${label} level (dBFS)`,
			`${label} stem peak in whole dBFS (−60 = silent or absent).`,
			'-24',
			'mixer',
		),
	]
})

export const VARIABLE_DEFS: readonly VariableDef[] = [
	v('song_title', 'Focused song title', 'Title of the focused setlist row.', 'Peaches', 'song'),
	v('song_index', 'Focused song index', '1-based focused song index.', '3', 'song'),
	v('song_bpm', 'Focused song BPM', 'BPM of the focused song.', '82', 'song'),
	v('song_key', 'Focused song key', 'Musical key of the focused song.', 'C', 'song'),
	v('song_sig', 'Focused song signature', 'Time signature of the focused song.', '4/4', 'song'),
	v('song_bpm_sig', 'Focused song BPM · signature', 'BPM and signature, e.g. “82 · 4/4”.', '82 · 4/4', 'song'),
	v(
		'song_meta',
		'Focused song details',
		'BPM, key and signature, e.g. “82 BPM · C · 4/4”.',
		'82 BPM · C · 4/4',
		'song',
	),
	v('playing_row', 'Playing song index', '1-based playing row (0 when idle).', '2', 'song'),
	v('playing_title', 'Playing song title', 'Title of the playing song (empty when idle).', 'Hosanna', 'song'),
	v('playing_bpm', 'Playing song BPM', 'BPM of the playing song.', '122', 'song'),
	v('playing_key', 'Playing song key', 'Key of the playing song.', 'C', 'song'),
	v('playing_sig', 'Playing song signature', 'Time signature of the playing song.', '4/4', 'song'),
	v('playing_bpm_sig', 'Playing song BPM · signature', 'BPM and signature of the playing song.', '122 · 4/4', 'song'),
	v('playing_meta', 'Playing song details', 'BPM, key and signature of the playing song.', '122 BPM · C · 4/4', 'song'),
	v('setlist_name', 'Open setlist name', 'Name of the open setlist.', 'Friday gig', 'song'),
	v('setlist_song_count', 'Setlist song count', 'Number of songs in the open setlist.', '12', 'song'),
	v('playing', 'Playing', 'true/false while transport is playing.', 'false', 'transport'),
	v('focused_row', 'Focused row', '1-based focused setlist row (0 when empty).', '3', 'transport'),
	v('start_advances', 'Start advances', 'true/false when Start moves on to the next song.', 'false', 'transport'),
	v('armed', 'Armed', 'true/false when Live is armed.', 'true', 'transport'),
	v('armed_reason', 'Armed reason', 'Why Live is armed or not (ok, not-live, mapping-mode, …).', 'ok', 'transport'),
	v('jump_waiting', 'Jump waiting timing', 'Armed jump timing (section, bar, beat, now) or empty.', 'bar', 'transport'),
	v(
		'jump_waiting_label',
		'Jump waiting label',
		'Armed jump as Live labels it (Queue, Next bar, …) or empty.',
		'Next bar',
		'transport',
	),
	v('jump_alt', 'Second Jump timing', 'Remembered JumpAlt timing (bar, beat, now).', 'bar', 'transport'),
	v(
		'jump_alt_label',
		'Second Jump label',
		'Second Jump button label (Next bar, Next beat, Now).',
		'Next bar',
		'transport',
	),
	v('jump_countdown', 'Jump countdown', 'Countdown label while a jump waits, e.g. “4 bars”.', '2 bars', 'transport'),
	v('jump_countdown_bars', 'Jump countdown (bars)', 'Whole bars left before the jump, or empty.', '2', 'transport'),
	v('jump_countdown_beats', 'Jump countdown (beats)', 'Beats left before the jump, or empty.', '7', 'transport'),
	v(
		'section_current_name',
		'Current section type',
		'Type/name of the playing section (verse, chorus, …).',
		'verse',
		'tracks',
	),
	v('section_current_index', 'Current section index', '1-based current section (0 when none).', '2', 'tracks'),
	v(
		'section_current_label',
		'Current section',
		'Playing section display label from sustain (e.g. “Verse 3”, “Chorus”).',
		'Verse 3',
		'tracks',
	),
	v('section_cursor_name', 'Section cursor type', 'Type/name under the section browse cursor.', 'chorus', 'tracks'),
	v('section_cursor_index', 'Section cursor index', '1-based section cursor (0 when none).', '3', 'tracks'),
	v(
		'section_cursor_label',
		'Section cursor',
		'Section cursor display label from sustain (e.g. “Chorus”, “Intro 1”).',
		'Chorus',
		'tracks',
	),
	v('section_cued_name', 'Cued section type', 'Type/name of the cued section.', 'bridge', 'tracks'),
	v('section_cued_index', 'Cued section index', '1-based cued section (0 when none).', '5', 'tracks'),
	v(
		'section_cued_label',
		'Cued section',
		'Cued section display label from sustain (e.g. “Bridge”, “Pre-chorus 1”).',
		'Bridge',
		'tracks',
	),
	v('loop', 'Loop', 'true/false when section loop is on.', 'false', 'tracks'),
	v('pad_sounding', 'Pad sounding key', 'Currently sounding pad key.', 'F', 'pad'),
	v('pad_pending', 'Pad pending key', 'Pending pad key (browse cursor).', 'A', 'pad'),
	v(
		'pad_pair',
		'Pad sounding → pending',
		'Sounding key, plus the pending key when it differs (“F → A”).',
		'F → A',
		'pad',
	),
	v('pad_running', 'Pad running', 'true/false while the pad layer is on.', 'true', 'pad'),
	v('pad_pending_differs', 'Pad pending differs', 'true/false when pending ≠ sounding.', 'true', 'pad'),
	v('click_running', 'Click running', 'true/false while the click is running.', 'false', 'click'),
	v('click_bpm', 'Click BPM', 'Live click tempo (may differ from the song after a nudge or tap).', '84', 'click'),
	v('accents', 'Accents', 'true/false when click accents are on.', 'true', 'click'),
	...busVariables,
	...roleVariables,
	v('view', 'Current view', 'Active Live view id.', 'workspace', 'view'),
	v('view_label', 'Current view label', 'Active Live view as sustain labels it.', 'Workspace', 'view'),
	v('mixer_open', 'Mixer panel open', 'true/false when the mixer panel is open.', 'false', 'view'),
	v('sidepane_open', 'Side pane open', 'true/false when the side pane is open.', 'false', 'view'),
	v('midi_inputs', 'MIDI inputs', 'Names of connected MIDI inputs, comma separated.', 'Pad, nanoKEY', 'session'),
	v('midi_outputs', 'MIDI outputs', 'Names of connected MIDI outputs, comma separated.', 'IAC Bus 1', 'session'),
	v('midi_in_count', 'MIDI input count', 'Number of MIDI input devices.', '2', 'session'),
	v('midi_out_count', 'MIDI output count', 'Number of MIDI output devices.', '1', 'session'),
	v('midi_last_patch', 'Last MIDI patch', 'Output patch that sent most recently.', 'Keys', 'session'),
	v('midi_last_message', 'Last MIDI message', 'Most recent output message, e.g. “PC 12”.', 'PC 12', 'session'),
	v('subscriber_count', 'OSC subscribers', 'Number of subscribed OSC (TCP) clients.', '1', 'session'),
	v('api_version', 'sustain API version', 'apiVersion from /sustain/version.', '1', 'session'),
	v('sustain_version', 'sustain version', 'Desktop app version from /sustain/version.', '1.8.0', 'session'),
	v('connected', 'Connected', 'true/false when authenticated to sustain.', 'true', 'session'),
]
