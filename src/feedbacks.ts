import type { CompanionFeedbackDefinitions, CompanionOptionValues } from '@companion-module/base'
import { FEEDBACK_DEFS } from './catalog/feedbacks.js'
import type ModuleInstance from './main.js'
import type { SustainState } from './state.js'

export type FeedbacksSchema = {
	[K in (typeof FEEDBACK_DEFS)[number]['id']]: {
		type: 'boolean'
		options: CompanionOptionValues
	}
}

/** Resolve a ControlStatus topicField, or local section amber. */
export function feedbackValue(state: SustainState, feedbackId: string, topicField: string): boolean {
	if (feedbackId === 'section_cursor_differs') {
		return state.sections.cursor > 0 && state.sections.cursor !== state.sections.current
	}
	const [topic, field] = topicField.split('.')
	if (!topic || !field) return false
	const block = state[topic as keyof SustainState]
	if (!block || typeof block !== 'object') return false
	return Boolean((block as Record<string, unknown>)[field])
}

export function UpdateFeedbacks(self: ModuleInstance): void {
	const defs: CompanionFeedbackDefinitions<FeedbacksSchema> = {}
	for (const def of FEEDBACK_DEFS) {
		defs[def.id] = {
			name: def.name,
			description: def.description,
			type: 'boolean',
			defaultStyle: def.defaultStyle
				? { bgcolor: def.defaultStyle.bgcolor, color: def.defaultStyle.color }
				: { bgcolor: 0xffffff, color: 0x000000 },
			options: [],
			callback: () => feedbackValue(self.state, def.id, def.topicField),
		}
	}
	self.setFeedbackDefinitions(defs)
}
