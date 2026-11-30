import type ModuleInstance from './main.js'
import type { SustainState } from './state.js'

export type VariablesSchema = {
	song_title: string
	song_index: string
	song_bpm: string
	song_key: string
	song_sig: string
	setlist_name: string
	setlist_song_count: string
	section_current_name: string
	section_cursor_name: string
	section_cued_name: string
	pad_sounding: string
	pad_pending: string
	armed_reason: string
	view: string
	playing: string
	armed: string
}

export function UpdateVariableDefinitions(self: ModuleInstance): void {
	self.setVariableDefinitions({
		song_title: { name: 'Focused song title' },
		song_index: { name: 'Focused song index (1-based)' },
		song_bpm: { name: 'Focused song BPM' },
		song_key: { name: 'Focused song key' },
		song_sig: { name: 'Focused song time signature' },
		setlist_name: { name: 'Open setlist name' },
		setlist_song_count: { name: 'Setlist song count' },
		section_current_name: { name: 'Current section name' },
		section_cursor_name: { name: 'Section browse cursor name' },
		section_cued_name: { name: 'Cued section name' },
		pad_sounding: { name: 'Pad sounding key' },
		pad_pending: { name: 'Pad pending key' },
		armed_reason: { name: 'Armed reason' },
		view: { name: 'Current view' },
		playing: { name: 'Transport playing (true/false)' },
		armed: { name: 'Live armed (true/false)' },
	})
}

export function ApplyVariables(self: ModuleInstance, state: SustainState): void {
	self.setVariableValues({
		song_title: state.song.title ?? '',
		song_index: String(state.song.index || ''),
		song_bpm: state.song.bpm != null ? String(state.song.bpm) : '',
		song_key: state.song.key ?? '',
		song_sig: state.song.sig ?? '',
		setlist_name: state.setlist.name ?? '',
		setlist_song_count: String(state.setlist.songCount || ''),
		section_current_name: state.sections.currentName ?? '',
		section_cursor_name: state.sections.cursorName ?? '',
		section_cued_name: state.sections.cuedName ?? '',
		pad_sounding: state.pad.sounding ?? '',
		pad_pending: state.pad.pending ?? '',
		armed_reason: state.armed.reason ?? '',
		view: state.view.view ?? '',
		playing: state.transport.playing ? 'true' : 'false',
		armed: state.armed.armed ? 'true' : 'false',
	})
}
