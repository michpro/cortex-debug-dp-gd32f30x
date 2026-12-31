import tseslint from 'typescript-eslint';

export default tseslint.config(
	{
		ignores: ['out/**', 'node_modules/**', 'data/**', 'scripts/**'],
	},
	...tseslint.configs.recommended.map((config) => ({ ...config, files: ['src/**/*.ts'] })),
);
