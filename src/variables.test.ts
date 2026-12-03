import { describe, expect, it } from 'vitest'
import { VARIABLE_DEFS } from './catalog/variables.js'
import { EMPTY_STATE, type SustainState } from './state.js'
import { ApplyVariables, VARIABLE_READERS, variableValues } from './variables.js'

const withState = (patch: Partial<{ [K in keyof SustainState]: Partial<SustainState[K]> }>): SustainState => {
	const out = structuredClone(EMPTY_STATE) as Record<string, unknown>
	for (const [k, v] of Object.entries(patch)) out[k] = { ...(out[k] as object), ...v }
	return out as SustainState
}

describe('variables', () => {
	it('has exactly one reader per VARIABLE_DEFS id', () => {
		expect(Object.keys(VARIABLE_READERS).sort()).toEqual(VARIABLE_DEFS.map((v) => v.id).sort())
	})

	it('formats song, jump, pad, section and view values', () => {
		const values = variableValues(
			withState({
				song: { bpm: 82, key: 'C', sig: '4/4' },
				jump: { waitingTiming: 'section', alt: 'beat', countdownLabel: '2 bars', countdownBars: 2 },
				pad: { sounding: 'F', pending: 'A', pendingDiffers: true },
				sections: {
					current: 2,
					cursor: 3,
					cued: 5,
					currentName: 'verse',
					cursorName: 'chorus',
					cuedName: 'bridge',
					currentLabel: 'Verse 3',
					cursorLabel: 'Chorus',
					cuedLabel: 'Bridge',
				},
				view: { view: 'session' },
			}),
		)
		expect(values.song_meta).toBe('82 BPM · C · 4/4')
		expect(values.song_bpm_sig).toBe('82 · 4/4')
		expect(values.jump_waiting_label).toBe('Queue')
		expect(values.jump_alt_label).toBe('Next beat')
		expect(values.jump_countdown).toBe('2 bars')
		expect(values.jump_countdown_bars).toBe('2')
		expect(values.pad_pair).toBe('F → A')
		expect(values.section_current_name).toBe('verse')
		expect(values.section_current_label).toBe('Verse 3')
		expect(values.section_cursor_label).toBe('Chorus')
		expect(values.section_cued_label).toBe('Bridge')
		expect(values.view_label).toBe('Players')
		expect(variableValues(withState({ view: { view: 'performance' } })).view_label).toBe('Performance')
	})

	it('formats gains and meters in dB', () => {
		const values = variableValues(
			withState({
				mixer: { tracksGain: 0.5, clickGain: 0, roleGain: { 'electric-guitar': 1 } },
				levels: { master: 0.125, roles: { bass: 1 } },
			}),
		)
		expect(values.gain_tracks).toBe('-6.0')
		expect(values.gain_click).toBe('-inf')
		expect(values.gain_master).toBe('0.0')
		expect(values.gain_role_electric_guitar).toBe('0.0')
		expect(values.level_master).toBe('-18')
		expect(values.level_pad).toBe('-60')
		expect(values.level_role_bass).toBe('0')
	})

	it('reports the latest MIDI message', () => {
		const values = variableValues(
			withState({
				midi: {
					inputs: [],
					outputs: [{ id: 'o', name: 'IAC', open: true }],
					lastSent: [
						{ patchId: 'a', patchName: 'Old', messageType: 'cc', value: 7, atMs: 1 },
						{ patchId: 'b', patchName: 'Keys', messageType: 'program', value: 12, atMs: 2 },
					],
				},
			}),
		)
		expect(values.midi_last_patch).toBe('Keys')
		expect(values.midi_last_message).toBe('PC 12')
		expect(values.midi_outputs).toBe('IAC')
		expect(values.midi_out_count).toBe('1')
	})

	it('pushes only changed values', () => {
		const pushes: Array<Record<string, string>> = []
		const self = { lastVariableValues: {}, setVariableValues: (v: Record<string, string>) => pushes.push(v) }
		ApplyVariables(self as never, EMPTY_STATE)
		expect(Object.keys(pushes[0]).length).toBe(VARIABLE_DEFS.length)
		ApplyVariables(self as never, EMPTY_STATE)
		expect(pushes.length).toBe(1)
		ApplyVariables(self as never, withState({ transport: { playing: true } }))
		expect(pushes[1]).toEqual({ playing: 'true' })
	})
})
