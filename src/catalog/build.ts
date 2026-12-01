import { readFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { ACTION_DEFS } from './actions.js'
import { CATALOG_FEEDBACK_DEFS } from './feedbacks.js'
import { PRESET_DEFS } from './presets.js'
import { CATALOG_SCHEMA_VERSION, MIN_COMPANION_VERSION, MODULE_ID, type CompanionCatalog } from './types.js'
import { VARIABLE_DEFS } from './variables.js'

function readModuleVersion(): string {
	const here = dirname(fileURLToPath(import.meta.url))
	// src/catalog → repo root; dist/catalog → repo root
	const root = join(here, '..', '..')
	const pkg = JSON.parse(readFileSync(join(root, 'package.json'), 'utf8')) as { version: string }
	return pkg.version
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
		presets: PRESET_DEFS.map(({ id, name, description, style, actionIds, feedbackIds, group }) => {
			const row: CompanionCatalog['presets'][number] = {
				id,
				name,
				style: { ...style },
				actionIds: [...actionIds],
				feedbackIds: [...feedbackIds],
				group,
			}
			if (description) row.description = description
			return row
		}),
	}
}

/** Stable JSON for catalog.json (sorted keys via fixed build order). */
export function catalogJson(moduleVersion?: string): string {
	return `${JSON.stringify(buildCatalog(moduleVersion), null, '\t')}\n`
}
