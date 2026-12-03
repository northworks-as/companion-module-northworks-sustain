import { MIXER_BUSES, MIXER_BUS_LABELS } from '../constants.js'
import type { PresetDef, PresetFeedbackRef } from '../types.js'
import { FILL, HUES, WHITE, mix } from '../../style/tokens.js'
import { fb, local, v } from './helpers.js'
import { BUS_MUTE, MUTE_TOGGLE, ROLE_LOCALS, ROLE_OPTION, ROLE_TEMPLATE } from './mixer.js'

const focusWash = mix(WHITE, FILL, 0.12)
const cueWash = mix(HUES.warning.color, FILL, 0.18)

/**
 * Stream Deck+ encoders: place ONE preset on the encoder (LCD cell above the
 * dial). That single instance owns rotate + press + live LCD text — Companion
 * does not need a second copy of the same preset on the strip.
 *
 * Browse dials use `/sustain/section/focus/prev|next` which already walks
 * songs and open sections (sustain trackNav), then `/sustain/section/commit`.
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

/** White focus ring on the right column (sustain walk cursor). */
const rightFocus: PresetFeedbackRef = {
	feedbackId: 'section_cursor_active',
	overrides: [
		{ element: 'frame_right', property: 'borderColor', value: WHITE },
		{ element: 'frame_right', property: 'color', value: focusWash },
	],
}

/** Yellow when the right column’s focused section is the cued one. */
const rightCued: PresetFeedbackRef = {
	feedbackId: 'section_cursor_is_cued',
	overrides: [
		{ element: 'frame_right', property: 'borderColor', value: HUES.warning.color },
		{ element: 'frame_right', property: 'color', value: cueWash },
		{ element: 'right_value', property: 'color', value: HUES.warning.bright },
	],
}

/** Left column keeps cue visible even when focus scrolls away. */
const leftCued: PresetFeedbackRef[] = [
	{
		feedbackId: 'section_cued',
		overrides: [
			{ element: 'frame_left', property: 'borderColor', value: HUES.warning.color },
			{ element: 'frame_left', property: 'color', value: cueWash },
			{ element: 'left_sub', property: 'color', value: HUES.warning.bright },
			{ element: 'left_sub', property: 'opacity', value: 100 },
		],
	},
	{
		feedbackId: 'section_cued',
		invert: true,
		overrides: [{ element: 'left_sub', property: 'opacity', value: 0 }],
	},
]

const browseFeedbacks: PresetFeedbackRef[] = [
	fb('playing', 'active'),
	fb('loop', 'active'),
	...leftCued,
	rightFocus,
	rightCued,
]

export const ROTARY_PRESETS: PresetDef[] = [
	{
		...base,
		id: 'rotary_pad',
		name: 'Dial: Pad key',
		description:
			'Turn = pending key ±1 semitone, press = commit. Shows pending over ▶ sounding; caption reads PLAYING while the pad runs; white border when pending differs (sustain focus).',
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
			fb('pad_pending_differs', 'focus'),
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
		id: 'rotary_browse',
		name: 'Dial: Song + section (1 col)',
		description:
			'Turn = walk song/section focus (sustain section focus next/prev), press = commit. One-column LCD: focused section over playing song · current section; amber while focus differs.',
		group: 'tracks',
		section: 'browse',
		look: {
			kind: 'display',
			hue: 'tracks',
			caption: v('song_title'),
			value: v('section_cursor_label'),
			sub: `▶ ${v('playing_title')} · ${v('section_current_label')}`,
		},
		press: [{ actionId: 'section_commit' }],
		rotateLeft: [{ actionId: 'section_focus_prev' }],
		rotateRight: [{ actionId: 'section_focus_next' }],
		feedbacks: [
			fb('playing', 'active'),
			fb('loop', 'active'),
			fb('section_cursor_active', 'focus'),
			fb('section_cursor_is_cued', 'warn'),
			fb('section_cued', 'warn'),
			fb('focus_play_differs', 'warn'),
		],
		keywords: ['rotary', 'dial', 'encoder', 'section', 'song', 'browse'],
	},
	{
		...base,
		id: 'rotary_browse_2col',
		name: 'Dial: Song + section (2 col)',
		description:
			'Turn = walk song/section focus, press = commit. Two columns: LEFT = playing song · current section (yellow + CUED when a section is cued); RIGHT = focused song · cursor (white focus ring; yellow when cursor is the cued section).',
		group: 'tracks',
		section: 'browse',
		look: {
			kind: 'split',
			hue: 'tracks',
			left: {
				caption: v('playing_title'),
				value: v('section_current_label'),
				sub: v('section_cued_label'),
			},
			right: {
				caption: v('song_title'),
				value: v('section_cursor_label'),
				sub: 'FOCUS',
			},
		},
		press: [{ actionId: 'section_commit' }],
		rotateLeft: [{ actionId: 'section_focus_prev' }],
		rotateRight: [{ actionId: 'section_focus_next' }],
		feedbacks: browseFeedbacks,
		keywords: ['rotary', 'dial', 'encoder', 'section', 'song', 'browse', 'two-column'],
	},
	{
		...base,
		id: 'rotary_song',
		name: 'Dial: Song',
		description:
			'Turn = focus song only, press = Start. Shows the focused song over the playing one; amber when they differ. Prefer Dial: Song + section when you want section walking too.',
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
