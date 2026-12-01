import { describe, expect, it } from 'vitest'
import { VARIABLE_DEFS } from './catalog/variables.js'
import { EMPTY_STATE } from './state.js'
import { ApplyVariables } from './variables.js'

describe('ApplyVariables', () => {
	it('covers every VARIABLE_DEFS id', () => {
		const values: Record<string, string> = {}
		const self = {
			setVariableValues: (v: Record<string, string>) => {
				Object.assign(values, v)
			},
		}
		ApplyVariables(self as never, EMPTY_STATE)
		for (const v of VARIABLE_DEFS) {
			expect(values).toHaveProperty(v.id)
			expect(typeof values[v.id]).toBe('string')
		}
	})
})
