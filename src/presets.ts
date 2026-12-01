import type {
	CompanionButtonStyleProps,
	CompanionPresetDefinitions,
	CompanionPresetSection,
	CompanionTextSize,
} from '@companion-module/base'
import { PRESET_DEFS } from './catalog/presets.js'
import type { ModuleSchema } from './main.js'
import type ModuleInstance from './main.js'

function styleFor(preset: (typeof PRESET_DEFS)[number]): CompanionButtonStyleProps {
	const size = (preset.style.size ?? '14') as CompanionTextSize
	return {
		text: preset.style.text,
		size,
		color: preset.style.color,
		bgcolor: preset.style.bgcolor,
		show_topbar: false,
	}
}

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
					description: 'Focus prev / title (press = GO) / focus next',
					type: 'simple',
					presets: ['song_prev', 'song_display', 'song_next'],
				},
				{
					id: 'sections',
					name: 'Sections',
					description: 'Focus prev / cursor (press = commit) / focus next',
					type: 'simple',
					presets: ['section_prev', 'section_display', 'section_next'],
				},
				{
					id: 'pads',
					name: 'Pad keys',
					description: 'Pending prev / pending (press = commit) / next',
					type: 'simple',
					presets: ['pad_prev', 'pad_display', 'pad_next'],
				},
			],
		},
		{
			id: 'click',
			name: 'Click / tempo',
			definitions: [
				{
					id: 'click_group',
					name: 'Click',
					type: 'simple',
					presets: ['click_toggle', 'accents_toggle', 'tempo_down', 'tempo_up', 'tap_tempo'],
				},
			],
		},
		{
			id: 'mixer',
			name: 'Mixer',
			definitions: [
				{
					id: 'mutes',
					name: 'Mutes',
					type: 'simple',
					presets: ['mute_click', 'mute_pad', 'mute_master', 'mute_tracks', 'mute_guide'],
				},
			],
		},
		{
			id: 'tracks_ui',
			name: 'Tracks / UI',
			definitions: [
				{
					id: 'tracks_view',
					name: 'Tracks & panels',
					type: 'simple',
					presets: ['loop_toggle', 'tracks_play', 'mixer_panel', 'sidepane', 'pad_toggle'],
				},
			],
		},
	]

	const presets: CompanionPresetDefinitions<ModuleSchema> = {}
	for (const def of PRESET_DEFS) {
		const feedbackIds = [...def.feedbackIds, ...(def.localFeedbackIds ?? [])]
		presets[def.id] = {
			type: 'simple',
			name: def.name,
			style: styleFor(def),
			steps: [
				{
					down: def.actionIds.map((actionId) => ({ actionId, options: {} })),
					up: [],
				},
			],
			feedbacks: feedbackIds.map((feedbackId) => ({
				feedbackId,
				options: {},
				style:
					feedbackId === 'pad_pending_differs' || feedbackId === 'section_cursor_differs'
						? { bgcolor: 0xf9a825, color: 0x000000 }
						: feedbackId === 'playing'
							? { bgcolor: 0x1b5e20 }
							: {},
			})),
		}
	}

	self.setPresetDefinitions(structure, presets)
}
