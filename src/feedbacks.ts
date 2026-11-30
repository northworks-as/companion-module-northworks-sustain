import type ModuleInstance from './main.js'

export type FeedbacksSchema = {
	playing: { type: 'boolean'; options: Record<string, never> }
	armed: { type: 'boolean'; options: Record<string, never> }
	pad_pending_differs: { type: 'boolean'; options: Record<string, never> }
	pad_running: { type: 'boolean'; options: Record<string, never> }
	click_running: { type: 'boolean'; options: Record<string, never> }
	loop: { type: 'boolean'; options: Record<string, never> }
	click_muted: { type: 'boolean'; options: Record<string, never> }
	pad_muted: { type: 'boolean'; options: Record<string, never> }
	master_muted: { type: 'boolean'; options: Record<string, never> }
}

export function UpdateFeedbacks(self: ModuleInstance): void {
	self.setFeedbackDefinitions({
		playing: {
			name: 'Transport playing',
			type: 'boolean',
			defaultStyle: { bgcolor: 0x1b5e20, color: 0xffffff },
			options: [],
			callback: () => self.state.transport.playing,
		},
		armed: {
			name: 'Live armed',
			type: 'boolean',
			defaultStyle: { bgcolor: 0x1565c0, color: 0xffffff },
			options: [],
			callback: () => self.state.armed.armed,
		},
		pad_pending_differs: {
			name: 'Pad pending differs from sounding',
			type: 'boolean',
			defaultStyle: { bgcolor: 0xf9a825, color: 0x000000 },
			options: [],
			callback: () => self.state.pad.pendingDiffers,
		},
		pad_running: {
			name: 'Pad layer running',
			type: 'boolean',
			defaultStyle: { bgcolor: 0x6a1b9a, color: 0xffffff },
			options: [],
			callback: () => self.state.pad.running,
		},
		click_running: {
			name: 'Click running',
			type: 'boolean',
			defaultStyle: { bgcolor: 0x00838f, color: 0xffffff },
			options: [],
			callback: () => self.state.click.running,
		},
		loop: {
			name: 'Section loop on',
			type: 'boolean',
			defaultStyle: { bgcolor: 0xef6c00, color: 0xffffff },
			options: [],
			callback: () => self.state.sections.loop,
		},
		click_muted: {
			name: 'Click muted',
			type: 'boolean',
			defaultStyle: { bgcolor: 0xb71c1c, color: 0xffffff },
			options: [],
			callback: () => self.state.mixer.clickMuted,
		},
		pad_muted: {
			name: 'Pad muted',
			type: 'boolean',
			defaultStyle: { bgcolor: 0xb71c1c, color: 0xffffff },
			options: [],
			callback: () => self.state.mixer.padMuted,
		},
		master_muted: {
			name: 'Master muted',
			type: 'boolean',
			defaultStyle: { bgcolor: 0xb71c1c, color: 0xffffff },
			options: [],
			callback: () => self.state.mixer.masterMuted,
		},
	})
}
