/** Status topics from /sustain/update/<topic> and /sustain/state (apiVersion 1). */

export type SustainState = {
	transport: {
		playing: boolean
		focused: number
		playingRow: number
		startAdvances: boolean
	}
	setlist: { id: string; name: string | null; songCount: number }
	song: {
		id: string
		title: string
		index: number
		bpm: number | null
		key: string | null
		sig: string | null
	}
	sections: {
		current: number
		cued: number
		cursor: number
		loop: boolean
		currentName: string | null
		cuedName: string | null
		cursorName: string | null
	}
	pad: {
		sounding: string | null
		pending: string | null
		running: boolean
		pendingDiffers: boolean
	}
	click: { running: boolean; bpm: number | null; accents: boolean }
	mixer: {
		clickMuted: boolean
		padMuted: boolean
		masterMuted: boolean
		tracksMuted: boolean
		guideMuted: boolean
	}
	view: { view: string; mixerOpen: boolean; sidepaneOpen: boolean }
	armed: { armed: boolean; reason: string; subscriberCount: number }
}

export const EMPTY_STATE: SustainState = {
	transport: { playing: false, focused: 0, playingRow: 0, startAdvances: false },
	setlist: { id: '', name: null, songCount: 0 },
	song: { id: '', title: '', index: 0, bpm: null, key: null, sig: null },
	sections: {
		current: 0,
		cued: 0,
		cursor: 0,
		loop: false,
		currentName: null,
		cuedName: null,
		cursorName: null,
	},
	pad: { sounding: null, pending: null, running: false, pendingDiffers: false },
	click: { running: false, bpm: null, accents: true },
	mixer: {
		clickMuted: false,
		padMuted: false,
		masterMuted: false,
		tracksMuted: false,
		guideMuted: false,
	},
	view: { view: 'workspace', mixerOpen: false, sidepaneOpen: false },
	armed: { armed: false, reason: 'unknown', subscriberCount: 0 },
}

export type SustainTopic = keyof SustainState

export function mergeTopic(state: SustainState, topic: string, data: unknown): SustainState {
	if (!data || typeof data !== 'object') return state
	if (!(topic in EMPTY_STATE)) return state
	return {
		...state,
		[topic]: { ...state[topic as SustainTopic], ...data },
	}
}
