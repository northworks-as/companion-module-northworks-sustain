import { VARIABLE_DEFS } from './catalog/variables.js'
import type ModuleInstance from './main.js'
import type { SustainState } from './state.js'

export type VariablesSchema = {
	[K in (typeof VARIABLE_DEFS)[number]['id']]: string
}

type VariableReader = (state: SustainState) => string

/** One getter per variable id — keeps ApplyVariables aligned with VARIABLE_DEFS. */
const VARIABLE_READERS: Record<(typeof VARIABLE_DEFS)[number]['id'], VariableReader> = {
	song_title: (s) => s.song.title ?? '',
	song_index: (s) => String(s.song.index || ''),
	song_bpm: (s) => (s.song.bpm != null ? String(s.song.bpm) : ''),
	song_key: (s) => s.song.key ?? '',
	song_sig: (s) => s.song.sig ?? '',
	setlist_name: (s) => s.setlist.name ?? '',
	setlist_song_count: (s) => String(s.setlist.songCount || ''),
	section_current_name: (s) => s.sections.currentName ?? '',
	section_cursor_name: (s) => s.sections.cursorName ?? '',
	section_cued_name: (s) => s.sections.cuedName ?? '',
	pad_sounding: (s) => s.pad.sounding ?? '',
	pad_pending: (s) => s.pad.pending ?? '',
	armed_reason: (s) => s.armed.reason ?? '',
	view: (s) => s.view.view ?? '',
	mixer_open: (s) => (s.view.mixerOpen ? 'true' : 'false'),
	sidepane_open: (s) => (s.view.sidepaneOpen ? 'true' : 'false'),
	playing: (s) => (s.transport.playing ? 'true' : 'false'),
	armed: (s) => (s.armed.armed ? 'true' : 'false'),
}

export function UpdateVariableDefinitions(self: ModuleInstance): void {
	const defs: Record<string, { name: string }> = {}
	for (const v of VARIABLE_DEFS) {
		defs[v.id] = { name: v.name }
	}
	self.setVariableDefinitions(defs)
}

export function ApplyVariables(self: ModuleInstance, state: SustainState): void {
	const values: Record<string, string> = {}
	for (const v of VARIABLE_DEFS) {
		values[v.id] = VARIABLE_READERS[v.id](state)
	}
	self.setVariableValues(values)
}
