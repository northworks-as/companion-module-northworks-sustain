/**
 * OSC 1.0 encode/decode (i / f / s / T / F) plus SLIP framing for TCP.
 * Mirrors sustain’s apps/desktop/src/main/osc/osc-codec.ts (apiVersion 1).
 */

export type OscArg =
	| { type: 'int'; value: number }
	| { type: 'float'; value: number }
	| { type: 'string'; value: string }
	| { type: 'bool'; value: boolean }

function pad4(buf: Buffer): Buffer {
	const n = (4 - (buf.length % 4)) % 4
	if (n === 0) return buf
	return Buffer.concat([buf, Buffer.alloc(n)])
}

function oscString(s: string): Buffer {
	return pad4(Buffer.from(`${s}\0`, 'utf8'))
}

function oscInt(n: number): Buffer {
	const b = Buffer.alloc(4)
	b.writeInt32BE(Math.trunc(n), 0)
	return b
}

function oscFloat(n: number): Buffer {
	const b = Buffer.alloc(4)
	b.writeFloatBE(n, 0)
	return b
}

function coerceArgs(args: readonly OscArg[] | readonly unknown[]): OscArg[] {
	return args.map((a) => {
		if (a && typeof a === 'object' && 'type' in a) {
			return a as OscArg
		}
		if (typeof a === 'boolean') return { type: 'bool', value: a }
		if (typeof a === 'string') return { type: 'string', value: a }
		if (typeof a === 'number' && Number.isInteger(a)) {
			return { type: 'int', value: a }
		}
		if (typeof a === 'number') return { type: 'float', value: a }
		return { type: 'string', value: String(a) }
	})
}

export function encodeOscMessage(address: string, args: readonly OscArg[] | readonly unknown[] = []): Buffer {
	const typed = coerceArgs(args)
	let tags = ','
	const bodies: Buffer[] = []
	for (const a of typed) {
		switch (a.type) {
			case 'int':
				tags += 'i'
				bodies.push(oscInt(Number(a.value)))
				break
			case 'float':
				tags += 'f'
				bodies.push(oscFloat(Number(a.value)))
				break
			case 'string':
				tags += 's'
				bodies.push(oscString(String(a.value)))
				break
			case 'bool':
				tags += a.value ? 'T' : 'F'
				break
		}
	}
	return Buffer.concat([oscString(address), oscString(tags), ...bodies])
}

export type DecodedOscArg =
	| { type: 'int'; value: number }
	| { type: 'float'; value: number }
	| { type: 'string'; value: string }
	| { type: 'bool'; value: boolean }

export interface DecodedOscMessage {
	address: string
	args: DecodedOscArg[]
}

function readPaddedString(buf: Buffer, offset: number): { value: string; next: number } | null {
	let end = offset
	while (end < buf.length && buf[end] !== 0) end++
	if (end >= buf.length) return null
	const value = buf.toString('utf8', offset, end)
	const next = end + 1 + ((4 - ((end + 1 - offset) % 4)) % 4)
	return { value, next }
}

export function decodeOscMessage(buf: Buffer): DecodedOscMessage | null {
	if (buf.length < 4) return null
	if (buf[0] === 0x23) return null
	const addr = readPaddedString(buf, 0)
	if (!addr || !addr.value.startsWith('/')) return null
	const tags = readPaddedString(buf, addr.next)
	if (!tags || !tags.value.startsWith(',')) return null
	let offset = tags.next
	const args: DecodedOscArg[] = []
	for (let i = 1; i < tags.value.length; i++) {
		const tag = tags.value[i]
		switch (tag) {
			case 'i': {
				if (offset + 4 > buf.length) return null
				args.push({ type: 'int', value: buf.readInt32BE(offset) })
				offset += 4
				break
			}
			case 'f': {
				if (offset + 4 > buf.length) return null
				args.push({ type: 'float', value: buf.readFloatBE(offset) })
				offset += 4
				break
			}
			case 's': {
				const s = readPaddedString(buf, offset)
				if (!s) return null
				args.push({ type: 'string', value: s.value })
				offset = s.next
				break
			}
			case 'T':
				args.push({ type: 'bool', value: true })
				break
			case 'F':
				args.push({ type: 'bool', value: false })
				break
			default:
				return null
		}
	}
	return { address: addr.value, args }
}

export const SLIP_END = 0xc0
export const SLIP_ESC = 0xdb
export const SLIP_ESC_END = 0xdc
export const SLIP_ESC_ESC = 0xdd

export function slipEncode(packet: Buffer): Buffer {
	const out: number[] = [SLIP_END]
	for (const b of packet) {
		if (b === SLIP_END) {
			out.push(SLIP_ESC, SLIP_ESC_END)
		} else if (b === SLIP_ESC) {
			out.push(SLIP_ESC, SLIP_ESC_ESC)
		} else {
			out.push(b)
		}
	}
	out.push(SLIP_END)
	return Buffer.from(out)
}

export class SlipDecoder {
	private buf: number[] = []
	private esc = false

	push(chunk: Buffer): Buffer[] {
		const frames: Buffer[] = []
		for (const b of chunk) {
			if (this.esc) {
				this.esc = false
				if (b === SLIP_ESC_END) this.buf.push(SLIP_END)
				else if (b === SLIP_ESC_ESC) this.buf.push(SLIP_ESC)
				else this.buf.push(b)
				continue
			}
			if (b === SLIP_ESC) {
				this.esc = true
				continue
			}
			if (b === SLIP_END) {
				if (this.buf.length > 0) {
					frames.push(Buffer.from(this.buf))
					this.buf = []
				}
				continue
			}
			this.buf.push(b)
		}
		return frames
	}

	reset(): void {
		this.buf = []
		this.esc = false
	}
}
