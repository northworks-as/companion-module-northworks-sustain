import { InstanceBase, InstanceStatus, type SomeCompanionConfigField } from '@companion-module/base'
import { SustainClient } from './client.js'
import { GetConfigFields, type ModuleConfig } from './config.js'
import { UpdateActions, type ActionsSchema, type PendingValues } from './actions.js'
import { MIDI_FLASH_MS, UpdateFeedbacks, feedbacksForTopics, type FeedbacksSchema } from './feedbacks.js'
import { latestMidi } from './format.js'
import { UpdatePresets } from './presets.js'
import { UpgradeScripts } from './upgrades.js'
import { ApplyVariables, UpdateVariableDefinitions, type VariablesSchema } from './variables.js'
import { EMPTY_STATE, changedTopics, type SustainState } from './state.js'

export type ModuleSchema = {
	config: ModuleConfig
	secrets: undefined
	actions: ActionsSchema
	feedbacks: FeedbacksSchema
	variables: VariablesSchema
}

export { UpgradeScripts }

export default class ModuleInstance extends InstanceBase<ModuleSchema> {
	config!: ModuleConfig
	client: SustainClient | null = null
	state: SustainState = structuredClone(EMPTY_STATE)
	/** Values relative actions just sent, until sustain echoes them. */
	pending: PendingValues = new Map()
	lastVariableValues: Record<string, string> = {}
	midiFlashUntil = 0
	private lastMidiAt = 0
	private midiFlashTimer: NodeJS.Timeout | null = null

	constructor(internal: unknown) {
		super(internal)
	}

	async init(config: ModuleConfig): Promise<void> {
		this.config = config
		this.updateActions()
		this.updateFeedbacks()
		this.updatePresets()
		this.updateVariableDefinitions()
		ApplyVariables(this, this.state)
		await this.startClient()
	}

	async destroy(): Promise<void> {
		this.client?.destroy()
		this.client = null
		if (this.midiFlashTimer) clearTimeout(this.midiFlashTimer)
		this.midiFlashTimer = null
	}

	async configUpdated(config: ModuleConfig): Promise<void> {
		this.config = config
		await this.startClient()
	}

	getConfigFields(): SomeCompanionConfigField[] {
		return GetConfigFields()
	}

	updateActions(): void {
		UpdateActions(this)
	}

	updateFeedbacks(): void {
		UpdateFeedbacks(this)
	}

	updatePresets(): void {
		UpdatePresets(this)
	}

	updateVariableDefinitions(): void {
		UpdateVariableDefinitions(this)
	}

	private async startClient(): Promise<void> {
		this.client?.destroy()
		this.client = null

		const host = this.config.host?.trim()
		const pin = this.config.pin?.trim()
		const port = this.config.port || 53100

		if (!host || !pin) {
			this.updateStatus(InstanceStatus.BadConfig, 'Host and PIN are required')
			return
		}

		const client = new SustainClient()
		this.client = client

		client.on('status', (status, message) => {
			switch (status) {
				case 'connecting':
					this.updateStatus(InstanceStatus.Connecting, message)
					break
				case 'authing':
					this.updateStatus(InstanceStatus.Connecting, 'Authenticating…')
					break
				case 'ok':
					this.updateStatus(InstanceStatus.Ok, message)
					break
				case 'error':
					this.updateStatus(InstanceStatus.ConnectionFailure, message ?? 'Error')
					break
			}
		})

		client.on('log', (level, message) => {
			this.log(level, message)
		})

		client.on('state', (state: SustainState) => this.onState(state))

		await client.connect(host, port, pin)
	}

	private onState(state: SustainState): void {
		const topics = changedTopics(this.state, state)
		this.state = state
		if (topics.length === 0) return
		ApplyVariables(this, state)
		if (topics.includes('midi')) this.onMidi(state)
		const ids = feedbacksForTopics(topics)
		if (ids.length > 0) this.checkFeedbacks(...(ids as [string, ...string[]]))
	}

	/** Flash on a newer `lastSent` entry; timed on this machine so clock skew with sustain is irrelevant. */
	private onMidi(state: SustainState): void {
		const latest = latestMidi(state.midi.lastSent)
		if (!latest || latest.atMs <= this.lastMidiAt) return
		const first = this.lastMidiAt === 0
		this.lastMidiAt = latest.atMs
		if (first) return
		this.midiFlashUntil = Date.now() + MIDI_FLASH_MS
		if (this.midiFlashTimer) clearTimeout(this.midiFlashTimer)
		this.midiFlashTimer = setTimeout(() => {
			this.midiFlashTimer = null
			this.checkFeedbacks('midi_sent_flash')
		}, MIDI_FLASH_MS + 20)
	}
}
