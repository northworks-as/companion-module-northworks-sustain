/** Catalog shapes — keep aligned with sustain `packages/companion-catalog` schemaVersion 1. */

export const CATALOG_SCHEMA_VERSION = 1 as const
export const MODULE_ID = 'northworks-sustain' as const
export const MIN_COMPANION_VERSION = '5.1.0' as const

export type CatalogGroup = 'transport' | 'song' | 'pad' | 'click' | 'mixer' | 'tracks' | 'view' | 'session'

export type CatalogStyle = {
	text: string
	size?: string | number
	color: number
	bgcolor: number
	/** Rest-state primary icon as data:image/png;base64,… (same bytes as kit `icon`). */
	png64?: string
	/** Look kind so sustain can lay out icon+label vs caption/value/sub vs gauge. */
	kind?: Look['kind']
	/** Look hue — sustain draws the rest edge / border from HUES[hue]. */
	hue?: Hue
	/** Structured lines for key / display / meter (tokens OK; sustain expands samples). */
	caption?: string
	value?: string
	sub?: string
	/** Meter looks: sustain draws a static rest gauge (no live level). */
	gauge?: boolean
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
	| 'view_step'
	| 'jump_timing'
	| 'jump_alt'
	| 'jump_alt_current'
	| 'gain_db'
	| 'gain_step'
	| 'role_mute'
	| 'role_gain_db'
	| 'role_gain_step'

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
	/** Module-only: status field a read-modify-write action reads (gain steps). */
	stateField?: string
}

export type FeedbackOptionId = 'timing' | 'alt' | 'key' | 'role' | 'view'

/**
 * How a feedback resolves against its topicField:
 * - `truthy`: boolean / non-zero / non-empty array
 * - `equals`: field equals the option value (`any` = non-null, `alt` = bar|beat|now)
 * - `record`: `field[option]` is truthy (role maps)
 * - `local`: computed in the module from several fields
 * - `value`: value feedback (number/string) for preset local variables
 */
export type FeedbackMatch = 'truthy' | 'equals' | 'record' | 'local' | 'value'

export type FeedbackDef = {
	id: string
	name: string
	description: string
	/** Dot-path into ControlStatus (or `session.*` for module-local). */
	topicField: string
	group: CatalogGroup
	defaultStyle?: CatalogStyle
	match?: FeedbackMatch
	option?: FeedbackOptionId
	/** Extra topics a local feedback reads. */
	deps?: string[]
	/**
	 * Not representable in catalog schemaVersion 1 (computed, value-typed, or
	 * module-local). Excluded from catalog.json.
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

/* ---------- Presets (module-side richness; catalog gets a flat projection) ---------- */

export type Hue = 'accent' | 'danger' | 'warning' | 'tracks' | 'pad' | 'click' | 'neutral'

export type IconName =
	| 'play_arrow'
	| 'stop'
	| 'repeat'
	| 'playlist_add'
	| 'keyboard_double_arrow_right'
	| 'chevron_right'
	| 'chevron_left'
	| 'keyboard_arrow_up'
	| 'keyboard_arrow_down'
	| 'bolt'
	| 'music_note'
	| 'music_off'
	| 'add'
	| 'remove'
	| 'touch_app'
	| 'volume_up'
	| 'volume_off'
	| 'dashboard'
	| 'view_column'
	| 'timer'
	| 'piano'
	| 'view_timeline'
	| 'monitor'

export type IconRef = { name: IconName; hue: Hue }

/** An option value in a preset: literal, or a Companion expression. */
export type PresetOptionValue = string | number | boolean | { expr: string }
export type PresetOptions = Record<string, PresetOptionValue>

export type PresetActionRef = { actionId: string; options?: PresetOptions }

/**
 * Semantic feedback effect; the style kit maps it onto layered elements.
 * - `active`: hue wash + full-hue border (sustain `data-active`)
 * - `running`: active + swap to the alt icon/label (Play ↔ Stop)
 * - `warn`: amber border + value (jump waiting / dedicated cue displays)
 * - `muted`: danger wash, sub line reads MUTED
 * - `dim`: value fades (idle)
 * - `focus`: white border (sustain walk-cursor / focused pad)
 * - `flash`: white wash + border (MIDI sent)
 */
export type PresetState = 'active' | 'running' | 'warn' | 'muted' | 'dim' | 'focus' | 'flash'

export type PresetOverride = {
	element: string
	property: string
	value: string | number | boolean | null
}

export type PresetCondition = { feedbackId: string; options?: PresetOptions; invert?: boolean }

export type PresetFeedbackRef = PresetCondition & {
	/** Further conditions ANDed with this one (Companion logic operator). */
	and?: PresetCondition[]
} & (
		| { state: PresetState; /** Paint the state in this hue instead of the look’s. */ hue?: Hue; overrides?: undefined }
		| { state?: undefined; hue?: undefined; overrides: PresetOverride[] }
	)

/** Gauge source: a module variable or a preset local variable. Both read dBFS −60…0. */
export type LevelSource = { variable: string } | { local: string }

/** One text column inside a `split` look (Stream Deck+ two-column LCD). */
export type SplitColumn = { caption: string; value: string; sub?: string }

export type Look =
	| {
			kind: 'button'
			hue: Hue
			label: string
			icon?: IconRef
			/** Shown by the `running` state (Play → Stop). */
			alt?: { label?: string; icon?: IconRef }
			/** Extra icons other feedbacks switch on via overrides (ids `icon_<name>`). */
			extraIcons?: IconRef[]
	  }
	| { kind: 'key'; hue: Hue; caption: string; value: string; sub?: string }
	| { kind: 'meter'; hue: Hue; label: string; level: LevelSource; sub: string }
	| { kind: 'display'; hue: Hue; caption: string; value: string; sub?: string; level?: LevelSource }
	/** Two framed text columns (current | focused) for rotary LCDs. */
	| {
			kind: 'split'
			hue: Hue
			left: SplitColumn
			right: SplitColumn
			/** Default left / right frame hues (fall back to `hue`). */
			leftHue?: Hue
			rightHue?: Hue
			/** Full-strength border (playing chrome) instead of rest edge. */
			leftStrong?: boolean
			rightStrong?: boolean
	  }

export type PresetCategory =
	'transport' | 'pad' | 'click' | 'mixer' | 'views' | 'rotary' | 'feedback_view' | 'feedback_action'

export type PresetLocalVariable =
	| { name: string; kind: 'simple'; startup: string }
	| { name: string; kind: 'feedback'; feedbackId: string; options?: PresetOptions }

export type PresetDef = {
	id: string
	name: string
	description?: string
	group: CatalogGroup
	category: PresetCategory
	/** Companion preset group inside the category section. */
	section: string
	look: Look
	press?: PresetActionRef[]
	rotateLeft?: PresetActionRef[]
	rotateRight?: PresetActionRef[]
	feedbacks?: PresetFeedbackRef[]
	localVariables?: PresetLocalVariable[]
	/** Companion template group: one button per value of `variable`. */
	template?: { variable: string; values: ReadonlyArray<{ value: string; name: string }> }
	keywords?: string[]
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
