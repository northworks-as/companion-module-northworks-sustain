import { readFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { iconData } from '../style/kit.js'
import { FILL, HUES } from '../style/tokens.js'
import { ACTION_DEFS } from './actions.js'
import { CATALOG_FEEDBACK_DEFS } from './feedbacks.js'
import { PRESET_DEFS } from './presets/index.js'
import {
	CATALOG_SCHEMA_VERSION,
	MIN_COMPANION_VERSION,
	MODULE_ID,
	type CatalogStyle,
	type CompanionCatalog,
	type Look,
	type PresetDef,
} from './types.js'
import { VARIABLE_DEFS } from './variables.js'

function readModuleVersion(): string {
	const here = dirname(fileURLToPath(import.meta.url))
	// src/catalog → repo root; dist/catalog → repo root
	const root = join(here, '..', '..')
	const pkg = JSON.parse(readFileSync(join(root, 'package.json'), 'utf8')) as { version: string }
	return pkg.version
}

/**
 * Flat projection of a layered look for catalog.json (schemaVersion 1).
 * Always includes text/size/color/bgcolor; adds optional preview fields
 * (kind / hue / png64 / caption / value / sub / gauge) for sustain Settings.
 */
export function catalogStyle(look: Look): CatalogStyle {
	const base: CatalogStyle = {
		text: '',
		size: '14',
		color: HUES[look.hue].bright,
		bgcolor: FILL,
		kind: look.kind,
		hue: look.hue,
	}

	switch (look.kind) {
		case 'button': {
			base.text = look.label
			if (look.icon) base.png64 = iconData(look.icon)
			return base
		}
		case 'meter': {
			base.text = look.label
			base.caption = look.label
			base.sub = look.sub
			base.gauge = true
			return base
		}
		case 'key':
		case 'display': {
			const lines = [look.caption, look.value, look.sub].filter((s): s is string => Boolean(s))
			base.text = lines.join('\\n')
			base.caption = look.caption
			base.value = look.value
			if (look.sub) base.sub = look.sub
			return base
		}
		case 'split': {
			const lines = [
				look.left.caption,
				look.left.value,
				look.left.sub,
				look.right.caption,
				look.right.value,
				look.right.sub,
			].filter((s): s is string => Boolean(s))
			base.text = lines.join('\\n')
			return base
		}
	}
}

const CATALOG_FEEDBACK_IDS = new Set(CATALOG_FEEDBACK_DEFS.map((f) => f.id))

/** Press + rotary actions (schemaVersion 1 has no step/rotary bindings). */
export function presetActionIds(preset: PresetDef): string[] {
	const refs = [...(preset.press ?? []), ...(preset.rotateLeft ?? []), ...(preset.rotateRight ?? [])]
	return [...new Set(refs.map((r) => r.actionId))]
}

/** Catalog-representable feedbacks the preset uses (local / value feedbacks are dropped). */
export function presetFeedbackIds(preset: PresetDef): string[] {
	const ids = (preset.feedbacks ?? []).flatMap((f) => [f.feedbackId, ...(f.and ?? []).map((c) => c.feedbackId)])
	return [...new Set(ids)].filter((id) => CATALOG_FEEDBACK_IDS.has(id))
}

/** Build the sustain-facing catalog.json object from the typed tables. */
export function buildCatalog(moduleVersion = readModuleVersion()): CompanionCatalog {
	return {
		schemaVersion: CATALOG_SCHEMA_VERSION,
		moduleId: MODULE_ID,
		moduleVersion,
		minCompanionVersion: MIN_COMPANION_VERSION,
		actions: ACTION_DEFS.map(({ id, name, description, oscAddress, group, rotate, options }) => {
			const row: CompanionCatalog['actions'][number] = {
				id,
				name,
				description,
				oscAddress,
				group,
			}
			if (rotate) row.rotate = rotate
			if (options && Object.keys(options).length > 0) row.options = { ...options }
			return row
		}),
		feedbacks: CATALOG_FEEDBACK_DEFS.map(({ id, name, description, topicField, group, defaultStyle }) => {
			const row: CompanionCatalog['feedbacks'][number] = {
				id,
				name,
				description,
				topicField,
				group,
			}
			if (defaultStyle) row.defaultStyle = { ...defaultStyle }
			return row
		}),
		variables: VARIABLE_DEFS.map((v) => ({ ...v })),
		presets: PRESET_DEFS.map((preset) => {
			const row: CompanionCatalog['presets'][number] = {
				id: preset.id,
				name: preset.name,
				style: catalogStyle(preset.look),
				actionIds: presetActionIds(preset),
				feedbackIds: presetFeedbackIds(preset),
				group: preset.group,
			}
			if (preset.description) row.description = preset.description
			return row
		}),
	}
}

/** Stable JSON for catalog.json (sorted keys via fixed build order). */
export function catalogJson(moduleVersion?: string): string {
	return `${JSON.stringify(buildCatalog(moduleVersion), null, '\t')}\n`
}
