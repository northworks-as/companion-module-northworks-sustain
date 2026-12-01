import type { PresetCategory, PresetDef } from '../types.js'
import { CLICK_PRESETS } from './click.js'
import { FEEDBACK_ACTION_PRESETS } from './feedback-action.js'
import { FEEDBACK_VIEW_PRESETS } from './feedback-view.js'
import { MIXER_PRESETS } from './mixer.js'
import { PAD_PRESETS } from './pad.js'
import { ROTARY_PRESETS } from './rotary.js'
import { TRANSPORT_PRESETS } from './transport.js'
import { VIEW_PRESETS } from './views.js'

export const PRESET_DEFS: readonly PresetDef[] = [
	...TRANSPORT_PRESETS,
	...PAD_PRESETS,
	...CLICK_PRESETS,
	...MIXER_PRESETS,
	...VIEW_PRESETS,
	...ROTARY_PRESETS,
	...FEEDBACK_VIEW_PRESETS,
	...FEEDBACK_ACTION_PRESETS,
]

export const PRESET_BY_ID = new Map(PRESET_DEFS.map((p) => [p.id, p]))

/** Companion preset sections (top level) in display order. */
export const PRESET_CATEGORIES: ReadonlyArray<{ id: PresetCategory; name: string; description: string }> = [
	{
		id: 'transport',
		name: 'Transport',
		description: 'Start, Stop, Prev/Next, Loop and the Jump buttons — like sustain’s transport bar.',
	},
	{ id: 'pad', name: 'Pad', description: 'Pending-key chooser, Play/Stop and one key per pad.' },
	{ id: 'click', name: 'Click', description: 'Click Play/Stop, accents and tempo.' },
	{ id: 'mixer', name: 'Mixer', description: 'Mute buttons with post-fader meters (press = mute).' },
	{ id: 'views', name: 'Views', description: 'Jump to a Live view.' },
	{
		id: 'rotary',
		name: 'Rotary (Stream Deck +)',
		description: 'Dial presets: put them on the LCD cell above an encoder.',
	},
	{ id: 'feedback_view', name: 'Feedback', description: 'Status displays — no press action.' },
	{ id: 'feedback_action', name: 'Feedback with actions', description: 'Status displays that also act when pressed.' },
]

/** Preset group names inside a category (keyed `${category}:${section}`). */
export const PRESET_SECTION_NAMES: Record<string, string> = {
	'transport:playback': 'Start / Stop',
	'transport:navigation': 'Prev / Next',
	'transport:jumps': 'Loop & jumps',
	'pad:chooser': 'Chooser & Play/Stop',
	'pad:keys': 'Keys',
	'click:click': 'Click',
	'mixer:mutes': 'Mute + meter',
	'mixer:stems': 'Stem type mute + meter',
	'views:views': 'Views',
	'rotary:browse': 'Browse & nudge',
	'rotary:levels': 'Levels',
	'feedback_view:song_focused': 'Focused song',
	'feedback_view:song_playing': 'Playing song',
	'feedback_view:setlist': 'Setlist',
	'feedback_view:sections': 'Sections',
	'feedback_view:jump': 'Jump',
	'feedback_view:pad': 'Pad',
	'feedback_view:click': 'Click',
	'feedback_view:transport': 'Transport',
	'feedback_view:mutes': 'Mutes',
	'feedback_view:levels': 'Levels',
	'feedback_view:view': 'View',
	'feedback_view:midi': 'MIDI',
	'feedback_view:session': 'Session',
	'feedback_action:with_actions': 'Display + press',
}
