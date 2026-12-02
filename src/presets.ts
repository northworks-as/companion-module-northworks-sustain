import {
	ButtonGraphicsDecorationType,
	type CompanionLayeredButtonPresetDefinition,
	type CompanionPresetDefinitions,
	type CompanionPresetGroup,
	type CompanionPresetSection,
	type SomePresetActionEntry,
	type SomePresetLayeredFeedbackEntry,
} from '@companion-module/base'
import { PRESET_CATEGORIES, PRESET_DEFS, PRESET_SECTION_NAMES } from './catalog/presets/index.js'
import type {
	PresetActionRef,
	PresetCondition,
	PresetDef,
	PresetFeedbackRef,
	PresetLocalVariable,
	PresetOptions,
} from './catalog/types.js'
import type ModuleInstance from './main.js'
import { feedbackOverrides, lookElements } from './style/kit.js'

type PresetValue = string | number | boolean | { isExpression: true; value: string }

function presetOptions(options: PresetOptions | undefined): Record<string, PresetValue> {
	const out: Record<string, PresetValue> = {}
	for (const [key, value] of Object.entries(options ?? {})) {
		out[key] = typeof value === 'object' ? { isExpression: true, value: value.expr } : value
	}
	return out
}

function actions(refs: readonly PresetActionRef[] | undefined): SomePresetActionEntry[] {
	return (refs ?? []).map((r) => ({ actionId: r.actionId, options: presetOptions(r.options) }))
}

function condition(c: PresetCondition) {
	return { feedbackId: c.feedbackId, options: presetOptions(c.options), isInverted: c.invert ?? false }
}

function feedback(preset: PresetDef, ref: PresetFeedbackRef): SomePresetLayeredFeedbackEntry {
	const styleOverrides = feedbackOverrides(preset.look, ref)
	if (ref.and?.length) {
		return {
			feedbackId: 'internal:logicOperator',
			options: { operation: 'and' },
			children: { default: [condition(ref), ...ref.and.map(condition)] },
			styleOverrides,
		}
	}
	return { ...condition(ref), styleOverrides }
}

function localVariable(v: PresetLocalVariable) {
	return v.kind === 'simple'
		? { variableName: v.name, variableType: 'simple' as const, startupValue: v.startup }
		: {
				variableName: v.name,
				variableType: 'feedback' as const,
				feedbackId: v.feedbackId,
				options: presetOptions(v.options),
			}
}

/** One layered Companion preset from a typed preset row. */
export function layeredPreset(preset: PresetDef): CompanionLayeredButtonPresetDefinition {
	const step: CompanionLayeredButtonPresetDefinition['steps'][number] = { down: actions(preset.press), up: [] }
	if (preset.rotateLeft) step.rotate_left = actions(preset.rotateLeft)
	if (preset.rotateRight) step.rotate_right = actions(preset.rotateRight)
	const out: CompanionLayeredButtonPresetDefinition = {
		type: 'layered',
		name: preset.name,
		canvas: { decoration: ButtonGraphicsDecorationType.None },
		elements: lookElements(preset.look),
		feedbacks: (preset.feedbacks ?? []).map((ref) => feedback(preset, ref)),
		steps: [step],
	}
	if (preset.localVariables) out.localVariables = preset.localVariables.map(localVariable)
	if (preset.keywords) out.keywords = preset.keywords
	return out
}

/** Sections → groups: simple groups per section, a template group per templated preset. */
export function presetStructure(defs: readonly PresetDef[] = PRESET_DEFS): CompanionPresetSection[] {
	return PRESET_CATEGORIES.map((category) => {
		const inCategory = defs.filter((p) => p.category === category.id)
		const groups: CompanionPresetGroup[] = []
		const sections = [...new Set(inCategory.map((p) => p.section))]
		for (const section of sections) {
			const name = PRESET_SECTION_NAMES[`${category.id}:${section}`] ?? section
			const inSection = inCategory.filter((p) => p.section === section)
			const plain = inSection.filter((p) => !p.template).map((p) => p.id)
			if (plain.length > 0) groups.push({ id: `${category.id}_${section}`, type: 'simple', name, presets: plain })
			for (const p of inSection.filter((x) => x.template)) {
				groups.push({
					id: `${category.id}_${p.id}`,
					type: 'template',
					name: p.name,
					description: p.description,
					presetId: p.id,
					templateVariableName: p.template!.variable,
					templateValues: p.template!.values.map((v) => ({ value: v.value, name: `${p.name}: ${v.name}` })),
				})
			}
		}
		return { id: category.id, name: category.name, description: category.description, definitions: groups }
	})
}

export function buildPresets(defs: readonly PresetDef[] = PRESET_DEFS): {
	structure: CompanionPresetSection[]
	presets: CompanionPresetDefinitions
} {
	const presets: CompanionPresetDefinitions = {}
	for (const def of defs) presets[def.id] = layeredPreset(def)
	return { structure: presetStructure(defs), presets }
}

export function UpdatePresets(self: ModuleInstance): void {
	const { structure, presets } = buildPresets()
	self.setPresetDefinitions(structure, presets as never)
}
