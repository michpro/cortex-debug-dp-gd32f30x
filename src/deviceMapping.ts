export interface SvdMapping {
	readonly pattern: RegExp;
	readonly file: string;
}

/**
 * Maps the `device` value from launch.json (a device name from the GigaDevice
 * DFP or a full ordering code) to the SVD file bundled in `data/`.
 * Order matters: the first matching pattern wins.
 */
export const svdMappings: readonly SvdMapping[] = [
	{ pattern: /^GD32F303[CRVZ][BCE]/i, file: 'GD32F30x_HD.svd' },
	{ pattern: /^GD32F303[CRVZ][GIK]/i, file: 'GD32F30x_XD.svd' },
	{ pattern: /^GD32F30[57][A-Z]{2}/i, file: 'GD32F30x_CL.svd' },
];

export function findSvdFile(device: string): string | undefined {
	return svdMappings.find((mapping) => mapping.pattern.test(device))?.file;
}
