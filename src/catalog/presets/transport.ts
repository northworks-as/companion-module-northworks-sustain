import { edge } from '../../style/tokens.js'
import type { JumpAlt } from '../constants.js'
import type { Hue, PresetDef } from '../types.js'
import { fb, icon, v } from './helpers.js'

const base = { group: 'transport', category: 'transport' } as const

/** sustain JUMP_TIMING_META hues: bar green, beat amber, now red. */
export const JUMP_ALT_HUES: ReadonlyArray<[JumpAlt, Hue]> = [
	['bar', 'accent'],
	['beat', 'warning'],
	['now', 'danger'],
]

/** Mirrors sustain’s transport bar: Prev · Next | Start · Stop | Loop · Queue · second Jump. */
export const TRANSPORT_PRESETS: PresetDef[] = [
	{
		...base,
		id: 'start',
		name: 'Start',
		section: 'playback',
		description: 'Start / Enter (commits the section cursor when set). Lit while playing.',
		look: { kind: 'button', hue: 'accent', label: 'Start', icon: icon('play_arrow', 'accent') },
		press: [{ actionId: 'transport_start' }],
		feedbacks: [fb('playing', 'active')],
	},
	{
		...base,
		id: 'stop',
		name: 'Stop',
		section: 'playback',
		description: 'Stop playback. Lit while something plays.',
		look: { kind: 'button', hue: 'danger', label: 'Stop', icon: icon('stop', 'danger') },
		press: [{ actionId: 'transport_stop' }],
		feedbacks: [fb('playing', 'active')],
	},
	{
		...base,
		id: 'prev',
		name: 'Prev',
		section: 'navigation',
		description: 'Previous setlist row.',
		look: { kind: 'button', hue: 'neutral', label: 'Prev', icon: icon('keyboard_arrow_up', 'neutral') },
		press: [{ actionId: 'transport_prev' }],
	},
	{
		...base,
		id: 'next',
		name: 'Next',
		section: 'navigation',
		description: 'Next setlist row.',
		look: { kind: 'button', hue: 'neutral', label: 'Next', icon: icon('keyboard_arrow_down', 'neutral') },
		press: [{ actionId: 'transport_next' }],
	},
	{
		...base,
		id: 'loop',
		name: 'Loop',
		section: 'jumps',
		description: 'Toggle section loop. Lit while on.',
		look: { kind: 'button', hue: 'tracks', label: 'Loop', icon: icon('repeat', 'tracks') },
		press: [{ actionId: 'loop_toggle' }],
		feedbacks: [fb('loop', 'active')],
	},
	{
		...base,
		id: 'queue',
		name: 'Queue',
		section: 'jumps',
		description: 'Jump at the end of the playing section. Lit while queued.',
		look: { kind: 'button', hue: 'pad', label: 'Queue', icon: icon('playlist_add', 'pad') },
		press: [{ actionId: 'jump_section' }],
		feedbacks: [fb('jump_waiting', 'active', { timing: 'section' })],
	},
	{
		...base,
		id: 'next_bar',
		name: 'Next bar',
		section: 'jumps',
		description: 'Jump on the next bar line. Lit while waiting.',
		look: { kind: 'button', hue: 'accent', label: 'Next bar', icon: icon('keyboard_double_arrow_right', 'accent') },
		press: [{ actionId: 'jump_bar' }],
		feedbacks: [fb('jump_waiting', 'active', { timing: 'bar' })],
	},
	{
		...base,
		id: 'next_beat',
		name: 'Next beat',
		section: 'jumps',
		description: 'Jump on the next beat. Lit while waiting.',
		look: { kind: 'button', hue: 'warning', label: 'Next beat', icon: icon('chevron_right', 'warning') },
		press: [{ actionId: 'jump_beat' }],
		feedbacks: [fb('jump_waiting', 'active', { timing: 'beat' })],
	},
	{
		...base,
		id: 'now',
		name: 'Now',
		section: 'jumps',
		description: 'Jump as soon as possible. Lit while waiting.',
		look: { kind: 'button', hue: 'danger', label: 'Now', icon: icon('bolt', 'danger') },
		press: [{ actionId: 'jump_now' }],
		feedbacks: [fb('jump_waiting', 'active', { timing: 'now' })],
	},
	{
		...base,
		id: 'jump_alt',
		name: 'Second Jump',
		section: 'jumps',
		description: 'Follows sustain’s second Jump button (Next bar / beat / Now); press fires it.',
		look: {
			kind: 'button',
			hue: 'accent',
			label: v('jump_alt_label'),
			icon: icon('keyboard_double_arrow_right', 'accent'),
			extraIcons: [icon('chevron_right', 'warning'), icon('bolt', 'danger')],
		},
		press: [{ actionId: 'jump_alt_fire' }],
		feedbacks: [
			{
				feedbackId: 'jump_alt',
				options: { alt: 'beat' },
				overrides: [
					{ element: 'icon', property: 'enabled', value: false },
					{ element: 'icon_chevron_right', property: 'enabled', value: true },
					{ element: 'frame', property: 'borderColor', value: edge('warning') },
				],
			},
			{
				feedbackId: 'jump_alt',
				options: { alt: 'now' },
				overrides: [
					{ element: 'icon', property: 'enabled', value: false },
					{ element: 'icon_bolt', property: 'enabled', value: true },
					{ element: 'frame', property: 'borderColor', value: edge('danger') },
				],
			},
			...JUMP_ALT_HUES.map(([alt, hue]) => ({
				feedbackId: 'jump_waiting',
				options: { timing: 'alt' },
				and: [{ feedbackId: 'jump_alt', options: { alt } }],
				state: 'active' as const,
				hue,
			})),
		],
	},
]
