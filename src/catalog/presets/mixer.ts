import { MIXER_BUSES, MIXER_BUS_LABELS, STEM_ROLES, STEM_ROLE_LABELS, type MixerBus } from '../constants.js'
import type { PresetDef, PresetLocalVariable } from '../types.js'
import { fb, local, v } from './helpers.js'

/** Mute action + muted feedback per bus. */
export const BUS_MUTE: Record<MixerBus, { action: string; feedback: string; gainPrefix: string }> = {
	click: { action: 'mixer_click_mute', feedback: 'click_muted', gainPrefix: 'mixer_click' },
	pad: { action: 'mixer_pad_mute', feedback: 'pad_muted', gainPrefix: 'mixer_pad' },
	master: { action: 'mixer_master_mute', feedback: 'master_muted', gainPrefix: 'mixer_master' },
	tracks: { action: 'tracks_mute', feedback: 'tracks_muted', gainPrefix: 'tracks' },
	guide: { action: 'tracks_guide_mute', feedback: 'guide_muted', gainPrefix: 'tracks_guide' },
}

/** Template values for stem-role presets (one button per role). */
export const ROLE_TEMPLATE = {
	variable: 'role',
	values: STEM_ROLES.map((role) => ({ value: role, name: STEM_ROLE_LABELS[role] })),
} as const

const role = { expr: local('role') }

/** Local variables a stem-role preset reads: role id → label, level, gain. */
export const ROLE_LOCALS: PresetLocalVariable[] = [
	{ name: 'role', kind: 'simple', startup: STEM_ROLES[0] },
	{ name: 'label', kind: 'feedback', feedbackId: 'role_label', options: { role } },
	{ name: 'level', kind: 'feedback', feedbackId: 'role_level', options: { role } },
	{ name: 'gain', kind: 'feedback', feedbackId: 'role_gain', options: { role } },
]

export const ROLE_OPTION = role

/** Companion validates dropdown options before the action runs; omit → no OSC. */
export const MUTE_TOGGLE = { mode: 'toggle' as const }

const busPresets: PresetDef[] = MIXER_BUSES.map((bus) => ({
	id: `mute_${bus}`,
	name: `Mute ${MIXER_BUS_LABELS[bus].toLowerCase()}`,
	description: `${MIXER_BUS_LABELS[bus]} mute with a post-fader meter; press toggles mute.`,
	group: 'mixer',
	category: 'mixer',
	section: 'mutes',
	look: {
		kind: 'meter',
		hue: bus === 'tracks' || bus === 'guide' ? 'tracks' : bus === 'master' ? 'neutral' : bus,
		label: MIXER_BUS_LABELS[bus],
		level: { variable: `level_${bus}` },
		sub: `${v(`gain_${bus}`)} dB`,
	},
	press: [{ actionId: BUS_MUTE[bus].action, options: MUTE_TOGGLE }],
	feedbacks: [fb(BUS_MUTE[bus].feedback, 'muted')],
}))

export const MIXER_PRESETS: PresetDef[] = [
	...busPresets,
	{
		id: 'mute_stem_type',
		name: 'Mute stem type',
		description:
			'Mute every stem of one role (drums, bass, vocals, …) with its meter. Pick the role in the preset list.',
		group: 'mixer',
		category: 'mixer',
		section: 'stems',
		look: {
			kind: 'meter',
			hue: 'tracks',
			label: local('label'),
			level: { local: 'level' },
			sub: `${local('gain')} dB`,
		},
		press: [{ actionId: 'tracks_role_mute', options: { role, ...MUTE_TOGGLE } }],
		feedbacks: [fb('role_muted', 'muted', { role })],
		localVariables: ROLE_LOCALS,
		template: ROLE_TEMPLATE,
	},
]
