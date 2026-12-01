import { generateEslintConfig } from '@companion-module/tools/eslint/config.mjs'

const base = await generateEslintConfig({
	enableTypescript: true,
})

export default [
	{
		ignores: ['.agents/**', '.claude/**', '.cursor/**', 'dist/**', 'catalog.json', 'scripts/**', 'vitest.config.ts'],
	},
	...(Array.isArray(base) ? base : [base]),
	{
		files: ['src/**/*.test.ts'],
		rules: {
			'n/no-unpublished-import': 'off',
		},
	},
]
