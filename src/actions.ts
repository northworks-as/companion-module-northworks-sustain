import type ModuleInstance from './main.js'

export type ActionsSchema = {
	transport_go: { options: Record<string, never> }
	transport_stop: { options: Record<string, never> }
	transport_toggle: { options: Record<string, never> }
	transport_next: { options: Record<string, never> }
	transport_prev: { options: Record<string, never> }
	loop_toggle: { options: Record<string, never> }
	song_focus_next: { options: Record<string, never> }
	song_focus_prev: { options: Record<string, never> }
	section_focus_next: { options: Record<string, never> }
	section_focus_prev: { options: Record<string, never> }
	section_commit: { options: Record<string, never> }
	pad_pending_next: { options: Record<string, never> }
	pad_pending_prev: { options: Record<string, never> }
	pad_commit: { options: Record<string, never> }
	pad_toggle: { options: Record<string, never> }
	click_toggle: { options: Record<string, never> }
	mixer_click_mute: { options: Record<string, never> }
	mixer_pad_mute: { options: Record<string, never> }
	mixer_master_mute: { options: Record<string, never> }
	ping: { options: Record<string, never> }
}

function fire(self: ModuleInstance, address: string): () => Promise<void> {
	return async () => {
		await self.client?.send(address)
	}
}

export function UpdateActions(self: ModuleInstance): void {
	self.setActionDefinitions({
		transport_go: {
			name: 'Transport: GO',
			options: [],
			callback: fire(self, '/sustain/transport/go'),
		},
		transport_stop: {
			name: 'Transport: Stop',
			options: [],
			callback: fire(self, '/sustain/transport/stop'),
		},
		transport_toggle: {
			name: 'Transport: Toggle play',
			options: [],
			callback: fire(self, '/sustain/transport/toggle'),
		},
		transport_next: {
			name: 'Transport: Next song',
			options: [],
			callback: fire(self, '/sustain/transport/next'),
		},
		transport_prev: {
			name: 'Transport: Previous song',
			options: [],
			callback: fire(self, '/sustain/transport/prev'),
		},
		loop_toggle: {
			name: 'Loop: Toggle',
			options: [],
			callback: fire(self, '/sustain/loop/toggle'),
		},
		song_focus_next: {
			name: 'Song: Focus next',
			options: [],
			callback: fire(self, '/sustain/song/focus/next'),
		},
		song_focus_prev: {
			name: 'Song: Focus previous',
			options: [],
			callback: fire(self, '/sustain/song/focus/prev'),
		},
		section_focus_next: {
			name: 'Section: Focus next',
			options: [],
			callback: fire(self, '/sustain/section/focus/next'),
		},
		section_focus_prev: {
			name: 'Section: Focus previous',
			options: [],
			callback: fire(self, '/sustain/section/focus/prev'),
		},
		section_commit: {
			name: 'Section: Commit cursor',
			options: [],
			callback: fire(self, '/sustain/section/commit'),
		},
		pad_pending_next: {
			name: 'Pad: Pending next',
			options: [],
			callback: fire(self, '/sustain/pad/pending/next'),
		},
		pad_pending_prev: {
			name: 'Pad: Pending previous',
			options: [],
			callback: fire(self, '/sustain/pad/pending/prev'),
		},
		pad_commit: {
			name: 'Pad: Commit pending',
			options: [],
			callback: fire(self, '/sustain/pad/commit'),
		},
		pad_toggle: {
			name: 'Pad: Toggle layer',
			options: [],
			callback: fire(self, '/sustain/pad/toggle'),
		},
		click_toggle: {
			name: 'Click: Toggle',
			options: [],
			callback: fire(self, '/sustain/click/toggle'),
		},
		mixer_click_mute: {
			name: 'Mixer: Toggle click mute',
			options: [],
			callback: fire(self, '/sustain/mixer/click/mute'),
		},
		mixer_pad_mute: {
			name: 'Mixer: Toggle pad mute',
			options: [],
			callback: fire(self, '/sustain/mixer/pad/mute'),
		},
		mixer_master_mute: {
			name: 'Mixer: Toggle master mute',
			options: [],
			callback: fire(self, '/sustain/mixer/master/mute'),
		},
		ping: {
			name: 'Ping',
			options: [],
			callback: fire(self, '/sustain/ping'),
		},
	})
}
