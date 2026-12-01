/** Catalog shapes — keep aligned with sustain `packages/companion-catalog` schemaVersion 1. */

export const CATALOG_SCHEMA_VERSION = 1 as const
export const MODULE_ID = 'northworks-sustain' as const
export const MIN_COMPANION_VERSION = '4.0.0' as const

export type CatalogGroup = 'transport' | 'song' | 'pad' | 'click' | 'mixer' | 'tracks' | 'view' | 'session'

export type CatalogStyle = {
	text: string
	size?: string | number
	color: number
	bgcolor: number
}

/** How Companion builds OSC args for this action. */
export type ActionSend =
	| 'none'
	| 'fixed_delta'
	| 'mute'
	| 'song_target'
	| 'section_cue'
	| 'section_index'
	| 'pad_key'
	| 'pad_eq_value'
	| 'view'
	| 'float_value'

export type ActionDef = {
	id: string
	name: string
	description: string
	oscAddress: `/sustain/${string}`
	group: CatalogGroup
	rotate?: 'left' | 'right'
	/** Fixed catalog / fire options (e.g. tempo delta). */
	options?: Record<string, string | number | boolean>
	send: ActionSend
}

export type FeedbackDef = {
	id: string
	name: string
	description: string
	/** Dot-path into ControlStatus, or local compute id. */
	topicField: string
	group: CatalogGroup
	defaultStyle?: CatalogStyle
	/**
	 * Local-only feedback (not on ControlStatus). Excluded from catalog.json
	 * so sustain’s contract test stays green.
	 */
	local?: boolean
}

export type VariableDef = {
	id: string
	name: string
	description: string
	sample: string
	group: CatalogGroup
}

export type PresetDef = {
	id: string
	name: string
	description?: string
	style: CatalogStyle
	actionIds: string[]
	feedbackIds: string[]
	group: CatalogGroup
	/** Extra Companion-only feedbacks (e.g. local section amber). */
	localFeedbackIds?: string[]
}

export type CompanionCatalog = {
	schemaVersion: typeof CATALOG_SCHEMA_VERSION
	moduleId: typeof MODULE_ID
	moduleVersion: string
	minCompanionVersion: typeof MIN_COMPANION_VERSION
	actions: Array<{
		id: string
		name: string
		description: string
		oscAddress: string
		group: CatalogGroup
		rotate?: 'left' | 'right'
		options?: Record<string, string | number | boolean>
	}>
	feedbacks: Array<{
		id: string
		name: string
		description: string
		topicField: string
		group: CatalogGroup
		defaultStyle?: CatalogStyle
	}>
	variables: VariableDef[]
	presets: Array<{
		id: string
		name: string
		description?: string
		style: CatalogStyle
		actionIds: string[]
		feedbackIds: string[]
		group: CatalogGroup
	}>
}
