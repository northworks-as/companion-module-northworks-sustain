import { VARIABLE_DEFS } from './catalog/variables.js'
import type ModuleInstance from './main.js'
import type { SustainState } from './state.js'

export type VariablesSchema = {
	[K in (typeof VARIABLE_DEFS)[number]['id']]: string
}

export function UpdateVariableDefinitions(self: ModuleInstance): void {
	const defs: Record<string, { name: string }> = {}
	for (const v of VARIABLE_DEFS) {
		defs[v.id] = { name: v.name }
	}
	self.setVariableDefinitions(defs)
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
		mixer_open: state.view.mixerOpen ? 'true' : 'false',
		sidepane_open: state.view.sidepaneOpen ? 'true' : 'false',
		playing: state.transport.playing ? 'true' : 'false',
		armed: state.armed.armed ? 'true' : 'false',
	})
}
