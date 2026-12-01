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

type VersionData = {
	apiVersion?: number
	product?: string
	version?: string
}

const EXPECTED_API_VERSION = 1

/**
 * Long-lived TCP + SLIP OSC session to sustain’s remote control listener.
 * On every TCP connect (including reconnect) re-sends connect + subscribe + version.
 */
export class SustainClient extends EventEmitter {
	private tcp: TCPHelper | null = null
	private slip = new SlipDecoder()
	private state: SustainState = structuredClone(EMPTY_STATE)
	private destroyed = false
	private host = ''
	private port = 0
	private pin = ''
	private connectOk = false

	get currentState(): SustainState {
		return this.state
	}

	private setSession(patch: Partial<SustainState['session']>): void {
		const session = { ...this.state.session, ...patch }
		if (JSON.stringify(session) === JSON.stringify(this.state.session)) return
		this.state = { ...this.state, session }
		this.emit('state', this.state)
	}

	async connect(host: string, port: number, pin: string): Promise<void> {
		this.destroySocket()
		this.destroyed = false
		this.host = host
		this.port = port
		this.pin = pin
		this.connectOk = false
		this.slip.reset()
		this.state = structuredClone(EMPTY_STATE)
		this.emit('status', 'connecting')

		const tcp = new TCPHelper(host, port)
		this.tcp = tcp

		tcp.on('status_change', (status, message) => {
			if (status === InstanceStatus.Connecting) this.emit('status', 'connecting', message)
		})

		tcp.on('error', (err) => {
			this.connectOk = false
			this.setSession({ connected: false })
			this.emit('status', 'error', err.message)
			this.emit('log', 'error', `TCP: ${err.message}`)
		})

		tcp.on('end', () => {
			this.connectOk = false
			this.setSession({ connected: false })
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

	/** Re-auth + subscribe + version on every TCP connect (including reconnect). */
	private async onConnected(): Promise<void> {
		this.connectOk = false
		this.emit('status', 'authing')
		try {
			await this.send('/sustain/connect', [this.pin])
			await this.send('/sustain/subscribe')
			await this.send('/sustain/version')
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
				this.connectOk = true
				this.setSession({ connected: true })
				this.emit('status', 'ok')
				this.emit('log', 'info', `Connected to ${this.host}:${this.port}`)
			} else {
				this.connectOk = false
				this.setSession({ connected: false })
				const reason = body.reason ?? 'bad-pin'
				const message =
					reason === 'locked' ? 'PIN locked — too many failed attempts' : reason === 'bad-pin' ? 'Bad PIN' : reason
				this.emit('status', 'error', message)
			}
			return
		}

		if (address === '/sustain/reply/subscribe') {
			if (body.status === 'ok' && this.connectOk) {
				this.emit('status', 'ok')
			} else if (body.status === 'error') {
				const reason = body.reason ?? 'error'
				this.emit('status', 'error', reason === 'not-authed' ? 'Not authenticated' : reason)
			}
			return
		}

		if (address === '/sustain/reply/version') {
			this.onVersionReply(body)
			return
		}

		if (body.status === 'error') {
			this.emit('log', 'warn', `${address}: ${body.reason ?? 'error'}${body.detail ? ` (${body.detail})` : ''}`)
		}
	}

	private onVersionReply(body: ReplyJson): void {
		if (body.status !== 'ok') {
			this.emit('log', 'warn', `version: ${body.reason ?? 'error'}`)
			return
		}
		const data = (body.data ?? {}) as VersionData
		const apiVersion = data.apiVersion
		this.setSession({ apiVersion: apiVersion ?? null, version: data.version ?? null })
		if (apiVersion != null && apiVersion !== EXPECTED_API_VERSION) {
			this.emit(
				'log',
				'warn',
				`sustain apiVersion ${apiVersion} (module expects ${EXPECTED_API_VERSION}) — some actions may fail`,
			)
			this.emit('status', 'ok', `API v${apiVersion} (expected ${EXPECTED_API_VERSION})`)
		} else if (data.version) {
			this.emit('log', 'info', `sustain ${data.product ?? 'sustain'} ${data.version} (apiVersion ${apiVersion ?? '?'})`)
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
