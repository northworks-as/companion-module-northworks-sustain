import { describe, expect, it } from 'vitest'
import { decodeOscMessage, encodeOscMessage, SlipDecoder, slipEncode, SLIP_END } from './osc.js'

describe('OSC encode/decode', () => {
	it('round-trips address with no args', () => {
		const buf = encodeOscMessage('/sustain/ping')
		const msg = decodeOscMessage(buf)
		expect(msg).toEqual({ address: '/sustain/ping', args: [] })
	})

	it('round-trips int string bool float', () => {
		const buf = encodeOscMessage('/sustain/song/focus', [
			{ type: 'int', value: 3 },
			{ type: 'string', value: 'hello' },
			{ type: 'bool', value: true },
			{ type: 'float', value: 0.5 },
		])
		const msg = decodeOscMessage(buf)
		expect(msg?.address).toBe('/sustain/song/focus')
		expect(msg?.args).toEqual([
			{ type: 'int', value: 3 },
			{ type: 'string', value: 'hello' },
			{ type: 'bool', value: true },
			{ type: 'float', value: 0.5 },
		])
	})

	it('coerces bare JS values', () => {
		const buf = encodeOscMessage('/sustain/tempo/nudge', [-1])
		const msg = decodeOscMessage(buf)
		expect(msg?.args).toEqual([{ type: 'int', value: -1 }])
	})
})

describe('SLIP', () => {
	it('encode/decode frames a packet', () => {
		const packet = encodeOscMessage('/sustain/ping')
		const framed = slipEncode(packet)
		expect(framed[0]).toBe(SLIP_END)
		expect(framed[framed.length - 1]).toBe(SLIP_END)

		const dec = new SlipDecoder()
		const frames = dec.push(framed)
		expect(frames).toHaveLength(1)
		const frame = frames[0]
		if (!(frame instanceof Buffer)) throw new Error('expected SLIP frame')
		expect(decodeOscMessage(frame)).toEqual({ address: '/sustain/ping', args: [] })
	})
})
