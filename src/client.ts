import { EventEmitter } from 'node:events'
import { InstanceStatus, TCPHelper } from '@companion-module/base'
import { decodeOscMessage, encodeOscMessage, SlipDecoder, slipEncode, type OscArg } from './osc.js'
import { EMPTY_STATE, mergeTopic, type SustainState } from './state.js'

type ReplyJson = {
	status?: string
	reason?: string
	detail?: string
	data?: unknown
}

/**
 * Long-lived TCP + SLIP OSC session to sustain’s remote control listener.
 */
export class SustainClient extends EventEmitter {
	private tcp: TCPHelper | null = null
	private slip = new SlipDecoder()
	private state: SustainState = structuredClone(EMPTY_STATE)
	private destroyed = false
	private host = ''
	private port = 0
	private pin = ''

	get currentState(): SustainState {
		return this.state
	}

	async connect(host: string, port: number, pin: string): Promise<void> {
		this.destroySocket()
		this.destroyed = false
		this.host = host
		this.port = port
		this.pin = pin
		this.slip.reset()
		this.state = structuredClone(EMPTY_STATE)
		this.emit('status', 'connecting')

		const tcp = new TCPHelper(host, port)
		this.tcp = tcp

		tcp.on('status_change', (status, message) => {
			if (status === InstanceStatus.Connecting) this.emit('status', 'connecting', message)
		})

		tcp.on('error', (err) => {
			this.emit('status', 'error', err.message)
			this.emit('log', 'error', `TCP: ${err.message}`)
		})

		tcp.on('end', () => {
			if (!this.destroyed) this.emit('status', 'error', 'Disconnected')
		})

		tcp.on('data', (chunk) => this.onData(chunk))

		tcp.on('connect', () => {
			void this.onConnected()
		})
	}

	destroy(): void {
		this.destroyed = true
		this.destroySocket()
	}

	async send(address: string, args: readonly OscArg[] | readonly unknown[] = []): Promise<void> {
		if (!this.tcp?.isConnected) {
			this.emit('log', 'warn', `Not connected; drop ${address}`)
			return
		}
		const framed = slipEncode(encodeOscMessage(address, args))
		await this.tcp.sendAsync(framed)
	}

	private destroySocket(): void {
		if (this.tcp) {
			this.tcp.destroy()
			this.tcp = null
		}
		this.slip.reset()
	}

	private async onConnected(): Promise<void> {
		this.emit('status', 'authing')
		try {
			await this.send('/sustain/connect', [this.pin])
			await this.send('/sustain/subscribe')
		} catch (err) {
			this.emit('status', 'error', err instanceof Error ? err.message : String(err))
		}
	}

	private onData(chunk: Buffer): void {
		for (const frame of this.slip.push(chunk)) {
			const msg = decodeOscMessage(frame)
			if (!msg) continue
			if (msg.address.startsWith('/sustain/reply/')) {
				this.onReply(msg.address, msg.args[0]?.type === 'string' ? msg.args[0].value : '')
				continue
			}
			if (msg.address.startsWith('/sustain/update/')) {
				const topic = msg.address.slice('/sustain/update/'.length)
				const raw = msg.args[0]?.type === 'string' ? msg.args[0].value : ''
				this.onUpdate(topic, raw)
			}
		}
	}

	private onReply(address: string, jsonStr: string): void {
		let body: ReplyJson
		try {
			body = JSON.parse(jsonStr) as ReplyJson
		} catch {
			this.emit('log', 'warn', `Bad reply JSON on ${address}`)
			return
		}

		if (address === '/sustain/reply/connect') {
			if (body.status === 'ok') {
				this.emit('status', 'ok')
				this.emit('log', 'info', `Connected to ${this.host}:${this.port}`)
			} else {
				this.emit('status', 'error', body.reason ?? 'bad-pin')
			}
			return
		}

		if (address === '/sustain/reply/subscribe' && body.status === 'ok') {
			this.emit('status', 'ok')
		}

		if (body.status === 'error') {
			this.emit('log', 'warn', `${address}: ${body.reason ?? 'error'}${body.detail ? ` (${body.detail})` : ''}`)
		}
	}

	private onUpdate(topic: string, jsonStr: string): void {
		let data: unknown
		try {
			data = JSON.parse(jsonStr)
		} catch {
			this.emit('log', 'warn', `Bad update JSON for ${topic}`)
			return
		}
		this.state = mergeTopic(this.state, topic, data)
		this.emit('state', this.state)
	}
}
