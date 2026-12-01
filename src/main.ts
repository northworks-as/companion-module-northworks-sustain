import { InstanceBase, InstanceStatus, type SomeCompanionConfigField } from '@companion-module/base'
import { SustainClient } from './client.js'
import { GetConfigFields, type ModuleConfig } from './config.js'
import { UpdateActions, type ActionsSchema } from './actions.js'
import { FEEDBACK_DEFS } from './catalog/feedbacks.js'
import { UpdateFeedbacks, type FeedbacksSchema } from './feedbacks.js'
import { UpdatePresets } from './presets.js'
import { UpgradeScripts } from './upgrades.js'
import { ApplyVariables, UpdateVariableDefinitions, type VariablesSchema } from './variables.js'
import { EMPTY_STATE, type SustainState } from './state.js'

export type ModuleSchema = {
	config: ModuleConfig
	secrets: undefined
	actions: ActionsSchema
	feedbacks: FeedbacksSchema
	variables: VariablesSchema
}

export { UpgradeScripts }

const ALL_FEEDBACK_IDS = FEEDBACK_DEFS.map((f) => f.id)

export default class ModuleInstance extends InstanceBase<ModuleSchema> {
	config!: ModuleConfig
	client: SustainClient | null = null
	state: SustainState = structuredClone(EMPTY_STATE)

	constructor(internal: unknown) {
		super(internal)
	}

	async init(config: ModuleConfig): Promise<void> {
		this.config = config
		this.updateActions()
		this.updateFeedbacks()
		this.updatePresets()
		this.updateVariableDefinitions()
		await this.startClient()
	}

	async destroy(): Promise<void> {
		this.client?.destroy()
		this.client = null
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

		client.on('state', (state) => {
			this.state = state
			ApplyVariables(this, state)
			this.checkFeedbacks(...(ALL_FEEDBACK_IDS as [string, ...string[]]))
		})

		await client.connect(host, port, pin)
	}
}
