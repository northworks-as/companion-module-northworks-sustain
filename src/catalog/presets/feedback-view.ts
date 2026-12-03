import { MIXER_BUSES, MIXER_BUS_LABELS } from '../constants.js'
import type { CatalogGroup, Hue, LevelSource, PresetDef, PresetFeedbackRef, PresetLocalVariable } from '../types.js'
import { focusedSongSectionChrome, jumpWaiting, redBorder, songDialChrome, whiteBorder } from './browse-chrome.js'
import { fb, local, v } from './helpers.js'
import { BUS_MUTE, ROLE_LOCALS, ROLE_OPTION, ROLE_TEMPLATE } from './mixer.js'

type ShowSpec = {
	id: string
	name: string
	description: string
	group: CatalogGroup
	section: string
	hue: Hue
	caption: string
	value: string
	sub?: string
	level?: LevelSource
	feedbacks?: PresetFeedbackRef[]
	localVariables?: PresetLocalVariable[]
	template?: PresetDef['template']
}

/** View-only status button: no press actions. */
function show(spec: ShowSpec): PresetDef {
	const { hue, caption, value, sub, level, ...rest } = spec
	return {
		...rest,
		category: 'feedback_view',
		look: { kind: 'display', hue, caption, value, ...(sub ? { sub } : {}), ...(level ? { level } : {}) },
	}
}

const idle = fb('playing', 'dim')
const idleInverted: PresetFeedbackRef = { ...idle, invert: true }

function songSet(prefix: 'focused' | 'playing'): PresetDef[] {
	const varPrefix = prefix === 'focused' ? 'song' : 'playing'
	const caption = prefix === 'focused' ? 'FOCUSED' : 'PLAYING'
	const hue: Hue = 'accent'
	const feedbacks = prefix === 'playing' ? [idleInverted] : []
	const who = prefix === 'focused' ? 'focused' : 'playing'
	const section = prefix === 'focused' ? 'song_focused' : 'song_playing'
	const common = { group: 'song' as const, section, hue, feedbacks }
	return [
		show({
			...common,
			id: `fb_${prefix}_title`,
			name: `${caption} title`,
			description: `Title of the ${who} song.`,
			caption,
			value: v(`${varPrefix}_title`),
		}),
		show({
			...common,
			id: `fb_${prefix}_index`,
			name: `${caption} index`,
			description: `Setlist position of the ${who} song.`,
			caption: `${caption} #`,
			value: v(prefix === 'focused' ? 'song_index' : 'playing_row'),
			sub: `of ${v('setlist_song_count')}`,
		}),
		show({
			...common,
			id: `fb_${prefix}_bpm`,
			name: `${caption} BPM`,
			description: `Song BPM of the ${who} song (not the live click tempo).`,
			caption: 'BPM',
			value: v(`${varPrefix}_bpm`),
			sub: caption.toLowerCase(),
		}),
		show({
			...common,
			id: `fb_${prefix}_key`,
			name: `${caption} key`,
			description: `Key of the ${who} song.`,
			caption: 'KEY',
			value: v(`${varPrefix}_key`),
			sub: caption.toLowerCase(),
		}),
		show({
			...common,
			id: `fb_${prefix}_sig`,
			name: `${caption} signature`,
			description: `Time signature of the ${who} song.`,
			caption: 'SIG',
			value: v(`${varPrefix}_sig`),
			sub: caption.toLowerCase(),
		}),
		show({
			...common,
			id: `fb_${prefix}_bpm_sig`,
			name: `${caption} BPM · sig`,
			description: `BPM and signature of the ${who} song.`,
			caption: `${caption}`,
			value: v(`${varPrefix}_bpm_sig`),
		}),
		show({
			...common,
			id: `fb_${prefix}_full`,
			name: `${caption} song`,
			description: `Title with BPM, key and signature of the ${who} song.`,
			caption,
			value: v(`${varPrefix}_title`),
			sub: v(`${varPrefix}_meta`),
		}),
	]
}

const songPresets: PresetDef[] = [
	...songSet('focused'),
	...songSet('playing'),
	show({
		id: 'fb_setlist_name',
		name: 'Setlist name',
		description: 'Name of the open setlist.',
		group: 'song',
		section: 'setlist',
		hue: 'neutral',
		caption: 'SETLIST',
		value: v('setlist_name'),
	}),
	show({
		id: 'fb_setlist_count',
		name: 'Setlist song count',
		description: 'Number of songs in the open setlist.',
		group: 'song',
		section: 'setlist',
		hue: 'neutral',
		caption: 'SONGS',
		value: v('setlist_song_count'),
	}),
	show({
		id: 'fb_focus_play_mismatch',
		name: 'Focused vs playing',
		description: 'Focused song over the playing one; white while they differ, yellow only while a jump waits.',
		group: 'song',
		section: 'setlist',
		hue: 'neutral',
		caption: 'NEXT UP',
		value: v('song_title'),
		sub: `▶ ${v('playing_title')}`,
		feedbacks: songDialChrome,
	}),
]

const sectionPresets: PresetDef[] = [
	show({
		id: 'fb_current_song',
		name: 'Current song',
		description: 'Playing song title (for 1-column layouts next to a section dial); red while playing.',
		group: 'song',
		section: 'song_playing',
		hue: 'neutral',
		caption: 'NOW',
		value: v('playing_title'),
		sub: v('playing_meta'),
		feedbacks: [{ feedbackId: 'playing', overrides: redBorder('frame') }, idleInverted],
	}),
	show({
		id: 'fb_focused_song',
		name: 'Focused song',
		description:
			'Focused setlist song; red when it is playing, white while it differs; yellow only while a jump waits.',
		group: 'song',
		section: 'song_focused',
		hue: 'neutral',
		caption: 'FOCUS',
		value: v('song_title'),
		sub: v('song_meta'),
		feedbacks: songDialChrome,
	}),
	show({
		id: 'fb_section_current',
		name: 'Current section',
		description: 'Playing section as Live label (e.g. “Verse 3”); red while playing.',
		group: 'tracks',
		section: 'sections',
		hue: 'neutral',
		caption: 'NOW',
		value: v('section_current_label'),
		feedbacks: [{ feedbackId: 'playing', overrides: redBorder('frame') }],
	}),
	show({
		id: 'fb_section_current_index',
		name: 'Current section index',
		description: '1-based index of the playing section (number only).',
		group: 'tracks',
		section: 'sections',
		hue: 'neutral',
		caption: 'SECTION #',
		value: v('section_current_index'),
		sub: v('section_current_name'),
		feedbacks: [{ feedbackId: 'playing', overrides: redBorder('frame') }],
	}),
	show({
		id: 'fb_current_song_section',
		name: 'Current song · section',
		description: 'Playing song over the current section Live label; red while playing.',
		group: 'tracks',
		section: 'sections',
		hue: 'neutral',
		caption: v('playing_title'),
		value: v('section_current_label'),
		feedbacks: [{ feedbackId: 'playing', overrides: redBorder('frame') }, idleInverted],
	}),
	show({
		id: 'fb_section_cued',
		name: 'Cued section',
		description: 'Cued section as Live label; yellow while one is cued (dedicated cue display).',
		group: 'tracks',
		section: 'sections',
		hue: 'neutral',
		caption: 'CUED',
		value: v('section_cued_label'),
		feedbacks: [fb('section_cued', 'warn'), fb('section_cued', 'active')],
	}),
	show({
		id: 'fb_cued_song_section',
		name: 'Cued song · section',
		description:
			'Playing song (cue host) over the cued section Live label; yellow while a section is cued (dedicated cue display). Sustain has no separate cued-song index.',
		group: 'tracks',
		section: 'sections',
		hue: 'neutral',
		caption: v('playing_title'),
		value: v('section_cued_label'),
		sub: 'CUED',
		feedbacks: [fb('section_cued', 'warn'), fb('section_cued', 'active')],
	}),
	show({
		id: 'fb_section_cursor',
		name: 'Focused section',
		description:
			'Section cursor as Live label; red when it is the playing section, white while focused elsewhere; yellow only while a jump waits.',
		group: 'tracks',
		section: 'sections',
		hue: 'neutral',
		caption: 'FOCUS',
		value: v('section_cursor_label'),
		feedbacks: [
			{
				feedbackId: 'section_cursor_active',
				and: [{ feedbackId: 'section_cursor_differs', invert: true }],
				overrides: redBorder('frame'),
			},
			{
				feedbackId: 'section_cursor_differs',
				overrides: whiteBorder('frame'),
			},
			jumpWaiting('frame'),
		],
	}),
	show({
		id: 'fb_focused_song_section',
		name: 'Focused song · section',
		description:
			'Focused song over the section cursor Live label; red when focus is the playing section/song, white when focused elsewhere; yellow only while a jump waits.',
		group: 'tracks',
		section: 'sections',
		hue: 'neutral',
		caption: v('song_title'),
		value: v('section_cursor_label'),
		feedbacks: focusedSongSectionChrome,
	}),
	show({
		id: 'fb_section_loop',
		name: 'Loop state',
		description: 'Section loop on/off; shows the playing section as Live label.',
		group: 'tracks',
		section: 'sections',
		hue: 'tracks',
		caption: 'LOOP',
		value: v('section_current_label'),
		feedbacks: [fb('loop', 'active'), { ...fb('loop', 'dim'), invert: true }],
	}),
	show({
		id: 'fb_jump_waiting',
		name: 'Jump waiting',
		description: 'Which jump is armed (Queue, Next bar, …); lit while waiting.',
		group: 'transport',
		section: 'jump',
		hue: 'accent',
		caption: 'JUMP',
		value: v('jump_waiting_label'),
		feedbacks: [fb('jump_waiting', 'active', { timing: 'any' })],
	}),
	show({
		id: 'fb_jump_alt',
		name: 'Second Jump timing',
		description: 'What sustain’s second Jump button is set to.',
		group: 'transport',
		section: 'jump',
		hue: 'accent',
		caption: '2ND JUMP',
		value: v('jump_alt_label'),
		feedbacks: [
			{ feedbackId: 'jump_alt', options: { alt: 'beat' }, state: 'active', hue: 'warning' },
			{ feedbackId: 'jump_alt', options: { alt: 'now' }, state: 'active', hue: 'danger' },
		],
	}),
	show({
		id: 'fb_jump_countdown',
		name: 'Jump countdown',
		description: 'Bars/beats left before the armed jump lands.',
		group: 'transport',
		section: 'jump',
		hue: 'accent',
		caption: 'JUMP IN',
		value: v('jump_countdown'),
		sub: v('jump_waiting_label'),
		feedbacks: [fb('jump_waiting', 'active', { timing: 'any' })],
	}),
]

const padPresets: PresetDef[] = [
	show({
		id: 'fb_pad_sounding',
		name: 'Pad sounding',
		description: 'Sounding pad key with ▶; caption reads PLAYING while the pad runs.',
		group: 'pad',
		section: 'pad',
		hue: 'pad',
		caption: 'SOUNDING',
		value: v('pad_sounding'),
		sub: '▶',
		feedbacks: [
			fb('pad_running', 'active'),
			{
				feedbackId: 'pad_running',
				overrides: [{ element: 'caption', property: 'text', value: 'PLAYING' }],
			},
		],
	}),
	show({
		id: 'fb_pad_pending',
		name: 'Pad pending',
		description: 'Pending pad key; white focus border when it differs (match sustain).',
		group: 'pad',
		section: 'pad',
		hue: 'pad',
		caption: 'PENDING',
		value: v('pad_pending'),
		feedbacks: [fb('pad_pending_differs', 'focus')],
	}),
	show({
		id: 'fb_pad_pair',
		name: 'Pad sounding → pending',
		description: 'Sounding key, plus pending when it differs; white focus when pending differs.',
		group: 'pad',
		section: 'pad',
		hue: 'pad',
		caption: 'PAD',
		value: v('pad_pair'),
		feedbacks: [fb('pad_running', 'active'), fb('pad_pending_differs', 'focus')],
	}),
	show({
		id: 'fb_pad_running',
		name: 'Pad running',
		description: 'Pad layer on/off; caption reads PLAYING while it runs.',
		group: 'pad',
		section: 'pad',
		hue: 'pad',
		caption: 'PAD',
		value: v('pad_sounding'),
		sub: '▶',
		feedbacks: [
			fb('pad_running', 'active'),
			{
				feedbackId: 'pad_running',
				overrides: [{ element: 'caption', property: 'text', value: 'PLAYING' }],
			},
			{ ...fb('pad_running', 'dim'), invert: true },
		],
	}),
	show({
		id: 'fb_pad_pending_differs',
		name: 'Pad change pending',
		description: 'White focus border when a different pad key is pending.',
		group: 'pad',
		section: 'pad',
		hue: 'pad',
		caption: 'CHANGE',
		value: v('pad_pending'),
		sub: `from ${v('pad_sounding')}`,
		feedbacks: [{ ...fb('pad_pending_differs', 'dim'), invert: true }, fb('pad_pending_differs', 'focus')],
	}),
]

const clickPresets: PresetDef[] = [
	show({
		id: 'fb_click_running',
		name: 'Click running',
		description: 'Click on/off with the live tempo.',
		group: 'click',
		section: 'click',
		hue: 'click',
		caption: 'CLICK',
		value: v('click_bpm'),
		sub: 'BPM',
		feedbacks: [fb('click_running', 'active'), { ...fb('click_running', 'dim'), invert: true }],
	}),
	show({
		id: 'fb_click_bpm',
		name: 'Click BPM',
		description: 'Live click tempo (after nudges and taps).',
		group: 'click',
		section: 'click',
		hue: 'click',
		caption: 'CLICK BPM',
		value: v('click_bpm'),
	}),
	show({
		id: 'fb_accents',
		name: 'Accents',
		description: 'Click accents on/off.',
		group: 'click',
		section: 'click',
		hue: 'click',
		caption: 'ACCENTS',
		value: v('accents'),
		feedbacks: [fb('accents', 'active'), { ...fb('accents', 'dim'), invert: true }],
	}),
]

const transportPresets: PresetDef[] = [
	show({
		id: 'fb_playing',
		name: 'Playing',
		description: 'Lit while a song plays.',
		group: 'transport',
		section: 'transport',
		hue: 'accent',
		caption: 'PLAYING',
		value: v('playing_title'),
		feedbacks: [fb('playing', 'active'), idleInverted],
	}),
	show({
		id: 'fb_armed',
		name: 'Armed',
		description: 'Lit while Live is armed for triggers; dim when not.',
		group: 'transport',
		section: 'transport',
		hue: 'accent',
		caption: 'ARMED',
		value: v('armed'),
		feedbacks: [fb('armed', 'active'), { ...fb('armed', 'dim'), invert: true }],
	}),
	show({
		id: 'fb_armed_reason',
		name: 'Armed reason',
		description: 'Why Live is or is not armed (ok, not-live, mapping-mode, …). Amber when not armed.',
		group: 'transport',
		section: 'transport',
		hue: 'neutral',
		caption: 'LIVE',
		value: v('armed_reason'),
		feedbacks: [{ ...fb('armed', 'warn'), invert: true }],
	}),
	show({
		id: 'fb_focused_row',
		name: 'Focused row',
		description: 'Focused setlist row.',
		group: 'transport',
		section: 'transport',
		hue: 'neutral',
		caption: 'FOCUS ROW',
		value: v('focused_row'),
	}),
	show({
		id: 'fb_playing_row',
		name: 'Playing row',
		description: 'Playing setlist row (0 when idle).',
		group: 'transport',
		section: 'transport',
		hue: 'accent',
		caption: 'PLAY ROW',
		value: v('playing_row'),
		feedbacks: [idleInverted],
	}),
	show({
		id: 'fb_start_advances',
		name: 'Start advances',
		description: 'Lit when Start moves on to the next song.',
		group: 'transport',
		section: 'transport',
		hue: 'accent',
		caption: 'ADVANCE',
		value: v('start_advances'),
		feedbacks: [fb('start_advances', 'active'), { ...fb('start_advances', 'dim'), invert: true }],
	}),
]

const mutePresets: PresetDef[] = MIXER_BUSES.map((bus) =>
	show({
		id: `fb_muted_${bus}`,
		name: `${MIXER_BUS_LABELS[bus]} muted`,
		description: `${MIXER_BUS_LABELS[bus]} mute state (view only).`,
		group: 'mixer',
		section: 'mutes',
		hue: 'neutral',
		caption: MIXER_BUS_LABELS[bus].toUpperCase(),
		value: 'Live',
		feedbacks: [fb(BUS_MUTE[bus].feedback, 'muted')],
	}),
)

const levelPresets: PresetDef[] = [
	...MIXER_BUSES.map((bus) =>
		show({
			id: `fb_level_${bus}`,
			name: `${MIXER_BUS_LABELS[bus]} level`,
			description: `${MIXER_BUS_LABELS[bus]} post-fader meter and gain (view only).`,
			group: 'mixer',
			section: 'levels',
			hue: bus === 'tracks' || bus === 'guide' ? 'tracks' : bus === 'master' ? 'neutral' : bus,
			caption: MIXER_BUS_LABELS[bus].toUpperCase(),
			value: `${v(`gain_${bus}`)} dB`,
			level: { variable: `level_${bus}` },
			feedbacks: [fb(BUS_MUTE[bus].feedback, 'muted')],
		}),
	),
	show({
		id: 'fb_level_stem',
		name: 'Stem type level',
		description: 'Meter and gain for one stem role (view only). Pick the role in the preset list.',
		group: 'mixer',
		section: 'levels',
		hue: 'tracks',
		caption: local('label'),
		value: `${local('gain')} dB`,
		level: { local: 'level' },
		feedbacks: [fb('role_muted', 'muted', { role: ROLE_OPTION })],
		localVariables: ROLE_LOCALS,
		template: ROLE_TEMPLATE,
	}),
]

const viewPresets: PresetDef[] = [
	show({
		id: 'fb_view',
		name: 'Current view',
		description: 'The Live view that is showing.',
		group: 'view',
		section: 'view',
		hue: 'neutral',
		caption: 'VIEW',
		value: v('view_label'),
	}),
	show({
		id: 'fb_mixer_open',
		name: 'Mixer panel',
		description: 'Lit while the mixer panel is open.',
		group: 'view',
		section: 'view',
		hue: 'neutral',
		caption: 'MIXER',
		value: v('mixer_open'),
		feedbacks: [fb('mixer_open', 'active'), { ...fb('mixer_open', 'dim'), invert: true }],
	}),
	show({
		id: 'fb_sidepane_open',
		name: 'Side pane',
		description: 'Lit while the side pane is open.',
		group: 'view',
		section: 'view',
		hue: 'neutral',
		caption: 'SIDE PANE',
		value: v('sidepane_open'),
		feedbacks: [fb('sidepane_open', 'active'), { ...fb('sidepane_open', 'dim'), invert: true }],
	}),
]

const midiPresets: PresetDef[] = [
	show({
		id: 'fb_midi_inputs',
		name: 'MIDI inputs',
		description: 'Connected MIDI input devices; dim when none.',
		group: 'session',
		section: 'midi',
		hue: 'neutral',
		caption: 'MIDI IN',
		value: v('midi_inputs'),
		feedbacks: [{ ...fb('midi_inputs_any', 'dim'), invert: true }],
	}),
	show({
		id: 'fb_midi_outputs',
		name: 'MIDI outputs',
		description: 'Connected MIDI output devices; dim when none.',
		group: 'session',
		section: 'midi',
		hue: 'neutral',
		caption: 'MIDI OUT',
		value: v('midi_outputs'),
		feedbacks: [{ ...fb('midi_outputs_any', 'dim'), invert: true }],
	}),
	show({
		id: 'fb_midi_in_count',
		name: 'MIDI input count',
		description: 'Number of MIDI inputs; lit when any are present.',
		group: 'session',
		section: 'midi',
		hue: 'accent',
		caption: 'MIDI IN',
		value: v('midi_in_count'),
		feedbacks: [fb('midi_inputs_any', 'active')],
	}),
	show({
		id: 'fb_midi_out_count',
		name: 'MIDI output count',
		description: 'Number of MIDI outputs; lit when any are present.',
		group: 'session',
		section: 'midi',
		hue: 'accent',
		caption: 'MIDI OUT',
		value: v('midi_out_count'),
		feedbacks: [fb('midi_outputs_any', 'active')],
	}),
	show({
		id: 'fb_midi_last_sent',
		name: 'MIDI last sent',
		description: 'Most recent output-patch message; flashes when a new one goes out.',
		group: 'session',
		section: 'midi',
		hue: 'neutral',
		caption: v('midi_last_patch'),
		value: v('midi_last_message'),
		feedbacks: [fb('midi_sent_flash', 'flash')],
	}),
]

const sessionPresets: PresetDef[] = [
	show({
		id: 'fb_subscriber_count',
		name: 'OSC subscribers',
		description: 'Number of subscribed OSC (TCP) clients.',
		group: 'session',
		section: 'session',
		hue: 'neutral',
		caption: 'OSC CLIENTS',
		value: v('subscriber_count'),
	}),
	show({
		id: 'fb_api_ok',
		name: 'sustain connection',
		description: 'Lit when connected with apiVersion 1; amber otherwise.',
		group: 'session',
		section: 'session',
		hue: 'accent',
		caption: 'SUSTAIN',
		value: v('sustain_version'),
		sub: `API ${v('api_version')}`,
		feedbacks: [fb('api_ok', 'active'), { ...fb('api_ok', 'warn'), invert: true }],
	}),
]

export const FEEDBACK_VIEW_PRESETS: PresetDef[] = [
	...songPresets,
	...sectionPresets,
	...padPresets,
	...clickPresets,
	...transportPresets,
	...mutePresets,
	...levelPresets,
	...viewPresets,
	...midiPresets,
	...sessionPresets,
]
