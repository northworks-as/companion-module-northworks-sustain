/** Status topics from /sustain/update/<topic> and /sustain/state (apiVersion 1). */

export type MidiDevice = { id: string; name: string; open: boolean }
export type MidiLastSent = {
	patchId: string
	patchName: string
	messageType: 'program' | 'cc' | 'note'
	value: number
	atMs: number
}

export type SustainState = {
	transport: {
		playing: boolean
		focused: number
		playingRow: number
		startAdvances: boolean
	}
	setlist: { id: string | null; name: string | null; songCount: number }
	song: {
		id: string | null
		title: string | null
		index: number
		bpm: number | null
		key: string | null
		sig: string | null
	}
	playing: {
		row: number
		id: string | null
		title: string | null
		bpm: number | null
		key: string | null
		sig: string | null
	}
	jump: {
		waitingTiming: 'section' | 'bar' | 'beat' | 'now' | null
		alt: 'bar' | 'beat' | 'now'
		countdownBars: number | null
		countdownBeats: number | null
		countdownLabel: string | null
	}
	sections: {
		current: number
		cued: number
		cursor: number
		loop: boolean
		currentName: string | null
		cuedName: string | null
		cursorName: string | null
		/** Live display label (`Verse 3`) — sustain `sections.*Label`. */
		currentLabel: string | null
		cuedLabel: string | null
		cursorLabel: string | null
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
		clickGain: number
		padGain: number
		masterGain: number
		tracksGain: number
		guideGain: number
		roleGain: Record<string, number>
		roleMuted: Record<string, boolean>
	}
	levels: {
		click: number
		pad: number
		master: number
		tracks: number
		guide: number
		roles: Record<string, number>
	}
	midi: { inputs: MidiDevice[]; outputs: MidiDevice[]; lastSent: MidiLastSent[] }
	view: { view: string; mixerOpen: boolean; sidepaneOpen: boolean }
	armed: { armed: boolean; reason: string | null; subscriberCount: number }
	/** Module-local: connection + `/sustain/version`. Never merged from the wire. */
	session: { connected: boolean; apiVersion: number | null; version: string | null }
}

export const EMPTY_STATE: SustainState = {
	transport: { playing: false, focused: 0, playingRow: 0, startAdvances: false },
	setlist: { id: null, name: null, songCount: 0 },
	song: { id: null, title: null, index: 0, bpm: null, key: null, sig: null },
	playing: { row: 0, id: null, title: null, bpm: null, key: null, sig: null },
	jump: { waitingTiming: null, alt: 'bar', countdownBars: null, countdownBeats: null, countdownLabel: null },
	sections: {
		current: 0,
		cued: 0,
		cursor: 0,
		loop: false,
		currentName: null,
		cuedName: null,
		cursorName: null,
		currentLabel: null,
		cuedLabel: null,
		cursorLabel: null,
	},
	pad: { sounding: null, pending: null, running: false, pendingDiffers: false },
	click: { running: false, bpm: null, accents: true },
	mixer: {
		clickMuted: false,
		padMuted: false,
		masterMuted: false,
		tracksMuted: false,
		guideMuted: false,
		clickGain: 1,
		padGain: 1,
		masterGain: 1,
		tracksGain: 1,
		guideGain: 1,
		roleGain: {},
		roleMuted: {},
	},
	levels: { click: 0, pad: 0, master: 0, tracks: 0, guide: 0, roles: {} },
	midi: { inputs: [], outputs: [], lastSent: [] },
	view: { view: 'workspace', mixerOpen: false, sidepaneOpen: false },
	armed: { armed: false, reason: 'not-live', subscriberCount: 0 },
	session: { connected: false, apiVersion: null, version: null },
}

export type SustainTopic = keyof SustainState

/** Topics sustain pushes (`CONTROL_STATUS_TOPICS`). */
export const SUSTAIN_TOPICS = [
	'transport',
	'setlist',
	'song',
	'playing',
	'jump',
	'sections',
	'pad',
	'click',
	'mixer',
	'levels',
	'midi',
	'view',
	'armed',
] as const satisfies readonly SustainTopic[]

const WIRE_TOPICS = new Set<string>(SUSTAIN_TOPICS)

export function mergeTopic(state: SustainState, topic: string, data: unknown): SustainState {
	if (!data || typeof data !== 'object' || Array.isArray(data)) return state
	if (!WIRE_TOPICS.has(topic)) return state
	return {
		...state,
		[topic]: { ...state[topic as SustainTopic], ...data },
	}
}

/** Topics whose JSON differs (shallow per topic, same rule as sustain diffControlStatus). */
export function changedTopics(prev: SustainState, next: SustainState): SustainTopic[] {
	const out: SustainTopic[] = []
	for (const topic of Object.keys(next) as SustainTopic[]) {
		if (prev[topic] !== next[topic] && JSON.stringify(prev[topic]) !== JSON.stringify(next[topic])) {
			out.push(topic)
		}
	}
	return out
}
