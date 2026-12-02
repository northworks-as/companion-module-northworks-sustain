import { MODULE_ID, type Hue, type IconName, type IconRef, type PresetFeedbackRef, type PresetState } from '../types.js'

/** `$(northworks-sustain:<id>)` */
export function v(id: string): string {
	return `$(${MODULE_ID}:${id})`
}

/** `$(local:<name>)` */
export function local(name: string): string {
	return `$(local:${name})`
}

export function icon(name: IconName, hue: Hue): IconRef {
	return { name, hue }
}

export function fb(feedbackId: string, state: PresetState, options?: PresetFeedbackRef['options']): PresetFeedbackRef {
	return options ? { feedbackId, state, options } : { feedbackId, state }
}
