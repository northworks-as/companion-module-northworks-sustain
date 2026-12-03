import { MIXER_BUSES, MIXER_BUS_LABELS } from '../constants.js'
import type { PresetDef } from '../types.js'
import { fb, local, v } from './helpers.js'
import { BUS_MUTE, MUTE_TOGGLE, ROLE_LOCALS, ROLE_OPTION, ROLE_TEMPLATE } from './mixer.js'

/**
 * Stream Deck+ encoders: place ONE preset on the encoder (LCD cell above the
 * dial). That single instance owns rotate + press + live LCD text — Companion
 * does not need a second copy of the same preset on the strip.
 */
const base = { category: 'rotary' } as const

const busRotaries: PresetDef[] = MIXER_BUSES.map((bus) => ({
	...base,
	id: `rotary_level_${bus}`,
	name: `Dial: ${MIXER_BUS_LABELS[bus]} level`,
	description: `Turn = ${MIXER_BUS_LABELS[bus].toLowerCase()} gain ±1 dB, press = mute. Shows gain and the post-fader meter.`,
	group: 'mixer',
	section: 'levels',
	look: {
		kind: 'display',
		hue: bus === 'tracks' || bus === 'guide' ? 'tracks' : bus === 'master' ? 'neutral' : bus,
		caption: MIXER_BUS_LABELS[bus].toUpperCase(),
		value: `${v(`gain_${bus}`)} dB`,
		level: { variable: `level_${bus}` },
	},
	press: [{ actionId: BUS_MUTE[bus].action, options: MUTE_TOGGLE }],
	rotateLeft: [{ actionId: `${BUS_MUTE[bus].gainPrefix}_gain_down` }],
	rotateRight: [{ actionId: `${BUS_MUTE[bus].gainPrefix}_gain_up` }],
	feedbacks: [fb(BUS_MUTE[bus].feedback, 'muted')],
	keywords: ['rotary', 'dial', 'encoder', 'fader'],
}))

export const ROTARY_PRESETS: PresetDef[] = [
	{
		...base,
		id: 'rotary_pad',
		name: 'Dial: Pad key',
		description:
			'Turn = pending key ±1 semitone, press = commit. Shows pending over ▶ sounding; caption reads PLAYING while the pad runs; amber when pending differs.',
		group: 'pad',
		section: 'browse',
		look: {
			kind: 'display',
			hue: 'pad',
			caption: 'PAD',
			value: v('pad_pending'),
			sub: `▶ ${v('pad_sounding')}`,
		},
		press: [{ actionId: 'pad_commit' }],
		rotateLeft: [{ actionId: 'pad_pending_prev' }],
		rotateRight: [{ actionId: 'pad_pending_next' }],
		feedbacks: [
			fb('pad_running', 'active'),
			{
				feedbackId: 'pad_running',
				overrides: [{ element: 'caption', property: 'text', value: 'PLAYING' }],
			},
			fb('pad_pending_differs', 'warn'),
		],
		keywords: ['rotary', 'dial', 'encoder'],
	},
	{
		...base,
		id: 'rotary_tempo',
		name: 'Dial: Tempo',
		description:
			'Turn = live click tempo ±1 BPM, press = tap. Shows click BPM (updates on nudge/tap) and the song signature.',
		group: 'click',
		section: 'browse',
		look: { kind: 'display', hue: 'click', caption: 'TEMPO', value: v('click_bpm'), sub: v('song_sig') },
		press: [{ actionId: 'tempo_tap' }],
		rotateLeft: [{ actionId: 'tempo_nudge_down' }],
		rotateRight: [{ actionId: 'tempo_nudge_up' }],
		feedbacks: [fb('click_running', 'active')],
		keywords: ['rotary', 'dial', 'encoder', 'bpm'],
	},
	{
		...base,
		id: 'rotary_section',
		name: 'Dial: Section',
		description:
			'Turn = walk the section cursor, press = commit. Shows Live section labels (e.g. Verse 3) for cursor and playing section; amber while they differ.',
		group: 'tracks',
		section: 'browse',
		look: {
			kind: 'display',
			hue: 'tracks',
			caption: 'SECTION',
			value: v('section_cursor_label'),
			sub: `now ${v('section_current_label')}`,
		},
		press: [{ actionId: 'section_commit' }],
		rotateLeft: [{ actionId: 'section_focus_prev' }],
		rotateRight: [{ actionId: 'section_focus_next' }],
		feedbacks: [fb('loop', 'active'), fb('section_cursor_differs', 'warn')],
		keywords: ['rotary', 'dial', 'encoder'],
	},
	{
		...base,
		id: 'rotary_song',
		name: 'Dial: Song',
		description:
			'Turn = focus song, press = Start. Shows the focused song over the playing one; amber when they differ.',
		group: 'song',
		section: 'browse',
		look: {
			kind: 'display',
			hue: 'accent',
			caption: `SONG ${v('song_index')}`,
			value: v('song_title'),
			sub: `▶ ${v('playing_title')}`,
		},
		press: [{ actionId: 'transport_start' }],
		rotateLeft: [{ actionId: 'song_focus_prev' }],
		rotateRight: [{ actionId: 'song_focus_next' }],
		feedbacks: [fb('playing', 'active'), fb('focus_play_differs', 'warn')],
		keywords: ['rotary', 'dial', 'encoder', 'setlist'],
	},
	{
		...base,
		id: 'rotary_view',
		name: 'Dial: View',
		description: 'Turn = cycle Live views, press = back to Workspace.',
		group: 'view',
		section: 'browse',
		look: { kind: 'display', hue: 'neutral', caption: 'VIEW', value: v('view_label') },
		press: [{ actionId: 'view_switch', options: { view: 'workspace' } }],
		rotateLeft: [{ actionId: 'view_prev' }],
		rotateRight: [{ actionId: 'view_next' }],
		keywords: ['rotary', 'dial', 'encoder'],
	},
	...busRotaries,
	{
		...base,
		id: 'rotary_level_stem',
		name: 'Dial: Stem type level',
		description: 'Turn = gain ±1 dB for one stem role, press = mute it. Pick the role in the preset list.',
		group: 'mixer',
		section: 'levels',
		look: {
			kind: 'display',
			hue: 'tracks',
			caption: local('label'),
			value: `${local('gain')} dB`,
			level: { local: 'level' },
		},
		press: [{ actionId: 'tracks_role_mute', options: { role: ROLE_OPTION, ...MUTE_TOGGLE } }],
		rotateLeft: [{ actionId: 'tracks_role_gain_down', options: { role: ROLE_OPTION } }],
		rotateRight: [{ actionId: 'tracks_role_gain_up', options: { role: ROLE_OPTION } }],
		feedbacks: [fb('role_muted', 'muted', { role: ROLE_OPTION })],
		localVariables: ROLE_LOCALS,
		template: ROLE_TEMPLATE,
		keywords: ['rotary', 'dial', 'encoder', 'fader', 'stem'],
	},
]
