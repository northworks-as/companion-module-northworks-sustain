import { FILL, HUES, REC, WHITE, mix } from '../../style/tokens.js'
import type { PresetFeedbackRef, PresetOverride } from '../types.js'
import { v } from './helpers.js'

/**
 * Sustain Live browse chrome for Stream Deck+ rotary / browse LCDs:
 * - Playing / current → --rec (red)
 * - Focused → white
 * - Yellow only while a jump waits (snap / queue / transition)
 * - Cue is a small yellow label, never a full-column wash
 */

const redWash = mix(REC, FILL, 0.08)
const focusWash = mix(WHITE, FILL, 0.12)
const cueWash = mix(HUES.warning.color, FILL, 0.18)

export function redBorder(element: string): PresetOverride[] {
	return [
		{ element, property: 'borderColor', value: REC },
		{ element, property: 'color', value: redWash },
	]
}

export function whiteBorder(element: string): PresetOverride[] {
	return [
		{ element, property: 'borderColor', value: WHITE },
		{ element, property: 'color', value: focusWash },
	]
}

export function yellowBorder(element: string): PresetOverride[] {
	return [
		{ element, property: 'borderColor', value: HUES.warning.color },
		{ element, property: 'color', value: cueWash },
	]
}

/** Yellow frame only while a jump / snap transition is waiting. */
export function jumpWaiting(element: string): PresetFeedbackRef {
	return {
		feedbackId: 'jump_waiting',
		options: { timing: 'any' },
		overrides: yellowBorder(element),
	}
}

/** Red when focus is on the playing section. */
export function focusOnPlayingSection(element: string): PresetFeedbackRef {
	return {
		feedbackId: 'section_cursor_active',
		and: [{ feedbackId: 'section_cursor_differs', invert: true }],
		overrides: redBorder(element),
	}
}

/** White when the section cursor is on a non-playing section. */
export function focusOnOtherSection(element: string): PresetFeedbackRef {
	return {
		feedbackId: 'section_cursor_differs',
		overrides: whiteBorder(element),
	}
}

/** Red when focus is on the song row and that song is playing. */
export function focusOnPlayingSong(element: string): PresetFeedbackRef {
	return {
		feedbackId: 'section_cursor_active',
		invert: true,
		and: [{ feedbackId: 'playing' }, { feedbackId: 'focus_play_differs', invert: true }],
		overrides: redBorder(element),
	}
}

/** White when focus is on a song row that is not the playing song. */
export function focusOnOtherSong(element: string): PresetFeedbackRef {
	return {
		feedbackId: 'section_cursor_active',
		invert: true,
		and: [{ feedbackId: 'focus_play_differs' }],
		overrides: whiteBorder(element),
	}
}

/**
 * One-column song+section dial: section layout by default (song caption, big
 * section value); when the walk cursor is on a song, promote the song title
 * to the big value line.
 */
export const browse1colLayout: PresetFeedbackRef = {
	feedbackId: 'section_cursor_active',
	invert: true,
	overrides: [
		{ element: 'caption', property: 'text', value: `SONG ${v('song_index')}` },
		{ element: 'value', property: 'text', value: v('song_title') },
	],
}

/** Hide the ▶ playing · current sub on 1-col while idle so song/section stay large. */
export const browse1colIdleHidePlayingSub: PresetFeedbackRef = {
	feedbackId: 'playing',
	invert: true,
	overrides: [{ element: 'sub', property: 'opacity', value: 0 }],
}

/** 1-col browse dial borders + song/section layout swap. */
export const browse1colChrome: PresetFeedbackRef[] = [
	focusOnPlayingSection('frame'),
	focusOnPlayingSong('frame'),
	focusOnOtherSection('frame'),
	focusOnOtherSong('frame'),
	browse1colLayout,
	browse1colIdleHidePlayingSub,
	jumpWaiting('frame'),
]

/** Left column: small yellow cue label only — never yellow the whole frame. */
export const leftCueLabelOnly: PresetFeedbackRef[] = [
	{
		feedbackId: 'section_cued',
		overrides: [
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

/**
 * Idle 2-col default is focused song | section (large, neutral). While playing
 * with a current section (song has tracks), restore current-left (red) /
 * focus-right and show the FOCUS sub label.
 */
export const browse2colPlayingLayout: PresetFeedbackRef = {
	feedbackId: 'playing',
	and: [{ feedbackId: 'section_current_active' }],
	overrides: [
		...redBorder('frame_left'),
		{ element: 'left_caption', property: 'text', value: v('playing_title') },
		{ element: 'left_value', property: 'text', value: v('section_current_label') },
		{ element: 'right_caption', property: 'text', value: v('song_title') },
		{ element: 'right_value', property: 'text', value: v('section_cursor_label') },
		{ element: 'right_sub', property: 'text', value: 'FOCUS' },
		{ element: 'right_sub', property: 'opacity', value: 100 },
	],
}

/**
 * Playing with no current section (song has no tracks): keep the playing song
 * large on the left and the focused song large on the right — do not shrink
 * the title into the caption just because the idle→playing layout swap ran.
 */
export const browse2colPlayingNoSectionLayout: PresetFeedbackRef = {
	feedbackId: 'playing',
	and: [{ feedbackId: 'section_current_active', invert: true }],
	overrides: [
		...redBorder('frame_left'),
		{ element: 'left_caption', property: 'text', value: 'PLAYING' },
		{ element: 'left_value', property: 'text', value: v('playing_title') },
		{ element: 'right_caption', property: 'text', value: `SONG ${v('song_index')}` },
		{ element: 'right_value', property: 'text', value: v('song_title') },
		{ element: 'right_sub', property: 'text', value: 'FOCUS' },
		{ element: 'right_sub', property: 'opacity', value: 100 },
	],
}

/** Hide the playing-only FOCUS sub while idle so the section value stays large. */
export const browse2colIdleHideFocusSub: PresetFeedbackRef = {
	feedbackId: 'playing',
	invert: true,
	overrides: [{ element: 'right_sub', property: 'opacity', value: 0 }],
}

/** 2-col browse: idle = song|section large (neutral); playing = red current | focus. */
export const browse2colChrome: PresetFeedbackRef[] = [
	...leftCueLabelOnly,
	browse2colPlayingLayout,
	browse2colPlayingNoSectionLayout,
	browse2colIdleHideFocusSub,
	focusOnPlayingSection('frame_right'),
	focusOnPlayingSong('frame_right'),
	focusOnOtherSection('frame_right'),
	focusOnOtherSong('frame_right'),
	jumpWaiting('frame_right'),
]

/** Song-only dial: red when that song is playing/current; white when focused elsewhere; yellow while jump waits. */
export const songDialChrome: PresetFeedbackRef[] = [
	{
		feedbackId: 'playing',
		and: [{ feedbackId: 'focus_play_differs', invert: true }],
		overrides: redBorder('frame'),
	},
	{
		feedbackId: 'focus_play_differs',
		overrides: whiteBorder('frame'),
	},
	jumpWaiting('frame'),
]

/** Shared chrome for focused-song · section companion buttons. */
export const focusedSongSectionChrome: PresetFeedbackRef[] = [
	focusOnPlayingSection('frame'),
	focusOnPlayingSong('frame'),
	focusOnOtherSection('frame'),
	focusOnOtherSong('frame'),
	jumpWaiting('frame'),
]
