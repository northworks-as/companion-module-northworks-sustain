import { PAD_KEYS } from '../constants.js'
import type { PresetDef } from '../types.js'
import { fb, icon, v } from './helpers.js'

const base = { group: 'pad', category: 'pad' } as const

/** `C#` → `cs` for stable preset ids. */
export function padKeyId(key: string): string {
	return key.toLowerCase().replace('#', 's')
}

const keyPresets: PresetDef[] = PAD_KEYS.map((key) => ({
	...base,
	id: `pad_key_${padKeyId(key)}`,
	name: `Pad ${key}`,
	section: 'keys',
	description: `Play the ${key} pad now. Lit while sounding; amber when pending.`,
	look: { kind: 'key', hue: 'pad', caption: 'PAD', value: key },
	press: [{ actionId: 'pad_key', options: { key } }],
	feedbacks: [fb('pad_key_pending', 'focus', { key }), fb('pad_key_sounding', 'active', { key })],
}))

export const PAD_PRESETS: PresetDef[] = [
	{
		...base,
		id: 'pad_prev',
		name: 'Pad key ◀',
		section: 'chooser',
		description: 'Pending pad key down a semitone.',
		look: { kind: 'button', hue: 'pad', label: 'Key', icon: icon('chevron_left', 'pad') },
		press: [{ actionId: 'pad_pending_prev' }],
	},
	{
		...base,
		id: 'pad_display',
		name: 'Pad pending (commit)',
		section: 'chooser',
		description:
			'Shows the pending key over ▶ sounding; press commits. Caption reads PLAYING while the pad runs; amber when pending differs.',
		look: { kind: 'key', hue: 'pad', caption: 'PENDING', value: v('pad_pending'), sub: `▶ ${v('pad_sounding')}` },
		press: [{ actionId: 'pad_commit' }],
		feedbacks: [
			fb('pad_running', 'active'),
			{
				feedbackId: 'pad_running',
				overrides: [{ element: 'caption', property: 'text', value: 'PLAYING' }],
			},
			fb('pad_pending_differs', 'focus'),
		],
	},
	{
		...base,
		id: 'pad_next',
		name: 'Pad key ▶',
		section: 'chooser',
		description: 'Pending pad key up a semitone.',
		look: { kind: 'button', hue: 'pad', label: 'Key', icon: icon('chevron_right', 'pad') },
		press: [{ actionId: 'pad_pending_next' }],
	},
	{
		...base,
		id: 'pad_play_stop',
		name: 'Pad Play/Stop',
		section: 'chooser',
		description: 'Start/stop the pad layer; Play turns into Stop while it runs.',
		look: {
			kind: 'button',
			hue: 'pad',
			label: 'Pad',
			icon: icon('play_arrow', 'pad'),
			alt: { icon: icon('stop', 'pad') },
		},
		press: [{ actionId: 'pad_toggle' }],
		feedbacks: [fb('pad_running', 'running')],
	},
	...keyPresets,
]
