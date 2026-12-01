import type { PresetDef } from '../types.js'
import { fb, icon, v } from './helpers.js'

const base = { group: 'click', category: 'click', section: 'click' } as const

export const CLICK_PRESETS: PresetDef[] = [
	{
		...base,
		id: 'click_play_stop',
		name: 'Click Play/Stop',
		description: 'Start/stop the click; Play turns into Stop while it runs.',
		look: {
			kind: 'button',
			hue: 'click',
			label: 'Click',
			icon: icon('play_arrow', 'click'),
			alt: { icon: icon('stop', 'click') },
		},
		press: [{ actionId: 'click_toggle' }],
		feedbacks: [fb('click_running', 'running')],
	},
	{
		...base,
		id: 'accents',
		name: 'Accents',
		description: 'Toggle the click accent pattern. Lit while on.',
		look: {
			kind: 'button',
			hue: 'click',
			label: 'Accents',
			icon: icon('music_off', 'click'),
			alt: { icon: icon('music_note', 'click') },
		},
		press: [{ actionId: 'accents_toggle' }],
		feedbacks: [fb('accents', 'running')],
	},
	{
		...base,
		id: 'tempo_down',
		name: 'Tempo −',
		description: 'Nudge song tempo down 1 BPM.',
		look: { kind: 'button', hue: 'click', label: 'Tempo', icon: icon('remove', 'click') },
		press: [{ actionId: 'tempo_nudge_down' }],
	},
	{
		...base,
		id: 'tempo_up',
		name: 'Tempo +',
		description: 'Nudge song tempo up 1 BPM.',
		look: { kind: 'button', hue: 'click', label: 'Tempo', icon: icon('add', 'click') },
		press: [{ actionId: 'tempo_nudge_up' }],
	},
	{
		...base,
		id: 'tap',
		name: 'Tap tempo',
		description: 'Tap tempo; shows the live click BPM.',
		look: { kind: 'display', hue: 'click', caption: 'TAP', value: v('click_bpm'), sub: 'BPM' },
		press: [{ actionId: 'tempo_tap' }],
		feedbacks: [fb('click_running', 'active')],
	},
]
