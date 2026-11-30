import type { CompanionPresetDefinitions, CompanionPresetSection } from '@companion-module/base'
import type { ModuleSchema } from './main.js'
import type ModuleInstance from './main.js'

export function UpdatePresets(self: ModuleInstance): void {
	const structure: CompanionPresetSection[] = [
		{
			id: 'transport',
			name: 'Transport',
			definitions: [
				{
					id: 'transport_basic',
					name: 'GO / Stop',
					type: 'simple',
					presets: ['go', 'stop', 'toggle'],
				},
			],
		},
		{
			id: 'browse',
			name: 'Browse / commit',
			definitions: [
				{
					id: 'songs',
					name: 'Songs',
					description: 'Focus prev / title / focus next + GO',
					type: 'simple',
					presets: ['song_prev', 'song_title', 'song_next', 'go'],
				},
				{
					id: 'sections',
					name: 'Sections',
					description: 'Focus prev / cursor / focus next + commit',
					type: 'simple',
					presets: ['section_prev', 'section_cursor', 'section_next', 'section_commit'],
				},
				{
					id: 'pads',
					name: 'Pad keys',
					description: 'Pending prev / pending / next + commit',
					type: 'simple',
					presets: ['pad_prev', 'pad_pending', 'pad_next', 'pad_commit'],
				},
			],
		},
	]

	const presets: CompanionPresetDefinitions<ModuleSchema> = {
		go: {
			type: 'simple',
			name: 'GO',
			style: { text: 'GO', size: '24', color: 0xffffff, bgcolor: 0x2e7d32, show_topbar: false },
			steps: [{ down: [{ actionId: 'transport_go', options: {} }], up: [] }],
			feedbacks: [{ feedbackId: 'playing', options: {}, style: { bgcolor: 0x1b5e20 } }],
		},
		stop: {
			type: 'simple',
			name: 'Stop',
			style: { text: 'Stop', size: '18', color: 0xffffff, bgcolor: 0xc62828, show_topbar: false },
			steps: [{ down: [{ actionId: 'transport_stop', options: {} }], up: [] }],
			feedbacks: [],
		},
		toggle: {
			type: 'simple',
			name: 'Toggle',
			style: { text: 'Play\\nPause', size: '14', color: 0xffffff, bgcolor: 0x37474f, show_topbar: false },
			steps: [{ down: [{ actionId: 'transport_toggle', options: {} }], up: [] }],
			feedbacks: [{ feedbackId: 'playing', options: {}, style: { bgcolor: 0x1b5e20 } }],
		},
		song_prev: {
			type: 'simple',
			name: 'Song ◀',
			style: { text: '◀', size: '24', color: 0xffffff, bgcolor: 0x455a64, show_topbar: false },
			steps: [{ down: [{ actionId: 'song_focus_prev', options: {} }], up: [] }],
			feedbacks: [],
		},
		song_next: {
			type: 'simple',
			name: 'Song ▶',
			style: { text: '▶', size: '24', color: 0xffffff, bgcolor: 0x455a64, show_topbar: false },
			steps: [{ down: [{ actionId: 'song_focus_next', options: {} }], up: [] }],
			feedbacks: [],
		},
		song_title: {
			type: 'simple',
			name: 'Song title',
			style: {
				text: '$(northworks-sustain:song_title)',
				size: '14',
				color: 0xffffff,
				bgcolor: 0x263238,
				show_topbar: false,
			},
			steps: [],
			feedbacks: [],
		},
		section_prev: {
			type: 'simple',
			name: 'Section ◀',
			style: { text: '◀', size: '24', color: 0xffffff, bgcolor: 0x5d4037, show_topbar: false },
			steps: [{ down: [{ actionId: 'section_focus_prev', options: {} }], up: [] }],
			feedbacks: [],
		},
		section_next: {
			type: 'simple',
			name: 'Section ▶',
			style: { text: '▶', size: '24', color: 0xffffff, bgcolor: 0x5d4037, show_topbar: false },
			steps: [{ down: [{ actionId: 'section_focus_next', options: {} }], up: [] }],
			feedbacks: [],
		},
		section_cursor: {
			type: 'simple',
			name: 'Section cursor',
			style: {
				text: '$(northworks-sustain:section_cursor_name)',
				size: '14',
				color: 0xffffff,
				bgcolor: 0x3e2723,
				show_topbar: false,
			},
			steps: [],
			feedbacks: [],
		},
		section_commit: {
			type: 'simple',
			name: 'Section commit',
			style: { text: 'Cue', size: '18', color: 0xffffff, bgcolor: 0xef6c00, show_topbar: false },
			steps: [{ down: [{ actionId: 'section_commit', options: {} }], up: [] }],
			feedbacks: [],
		},
		pad_prev: {
			type: 'simple',
			name: 'Pad ◀',
			style: { text: '◀', size: '24', color: 0xffffff, bgcolor: 0x6a1b9a, show_topbar: false },
			steps: [{ down: [{ actionId: 'pad_pending_prev', options: {} }], up: [] }],
			feedbacks: [],
		},
		pad_next: {
			type: 'simple',
			name: 'Pad ▶',
			style: { text: '▶', size: '24', color: 0xffffff, bgcolor: 0x6a1b9a, show_topbar: false },
			steps: [{ down: [{ actionId: 'pad_pending_next', options: {} }], up: [] }],
			feedbacks: [],
		},
		pad_pending: {
			type: 'simple',
			name: 'Pad pending',
			style: {
				text: '$(northworks-sustain:pad_pending)',
				size: '18',
				color: 0xffffff,
				bgcolor: 0x4a148c,
				show_topbar: false,
			},
			steps: [],
			feedbacks: [
				{
					feedbackId: 'pad_pending_differs',
					options: {},
					style: { bgcolor: 0xf9a825, color: 0x000000 },
				},
			],
		},
		pad_commit: {
			type: 'simple',
			name: 'Pad commit',
			style: { text: 'Hit', size: '18', color: 0xffffff, bgcolor: 0x8e24aa, show_topbar: false },
			steps: [{ down: [{ actionId: 'pad_commit', options: {} }], up: [] }],
			feedbacks: [],
		},
	}

	self.setPresetDefinitions(structure, presets)
}
