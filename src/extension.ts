import { Extension, extensions, ExtensionContext, window } from 'vscode';
import * as path from 'path';
import { svdMappings } from './deviceMapping';

interface SvdRegistry {
	registerSVDFile(expression: RegExp | string, path: string): void;
}

interface SupportTarget {
	id: string;
	name: string;
	extension: Extension<SvdRegistry>;
}

// Cortex-Debug and its successor MCU-Debug expose the same registerSVDFile API;
// the shared peripheral viewer (used by Cortex-Debug 1.6+ and MCU-Debug) exposes it too.
const supportTargets = [
	{ id: 'marus25.cortex-debug', name: 'Cortex-Debug' },
	{ id: 'mcu-debug.mcu-debug', name: 'MCU-Debug' },
	{ id: 'mcu-debug.peripheral-viewer', name: 'MCU Peripheral Viewer' },
];

export function activate(context: ExtensionContext): Thenable<void> | undefined {
	const targets: SupportTarget[] = [];
	for (const { id, name } of supportTargets) {
		const extension = extensions.getExtension<SvdRegistry>(id);
		if (extension) {
			targets.push({ id, name, extension });
		}
	}

	if (targets.length === 0) {
		window.showErrorMessage('Cortex-Debug or MCU-Debug is required for the GD32F30x device support pack');
		return;
	}

	const register = async (target: SupportTarget): Promise<string | undefined> => {
		try {
			const registry = await target.extension.activate();
			if (!registry || typeof registry.registerSVDFile !== 'function') {
				return `${target.name} does not provide registerSVDFile (Cortex-Debug v0.3.0 or later is required)`;
			}
			for (const mapping of svdMappings) {
				registry.registerSVDFile(mapping.pattern, path.join(context.extensionPath, 'data', mapping.file));
			}
			return undefined;
		} catch (error) {
			console.error(`Unable to register SVD files with ${target.name}`, error);
			const reason = error instanceof Error ? error.message : String(error);
			return `${target.name}: ${reason}`;
		}
	};

	return Promise.all(targets.map(register)).then((failures) => {
		const failed = failures.filter((failure): failure is string => failure !== undefined);
		for (const failure of failed) {
			console.error(`Unable to register GD32F30x SVD files: ${failure}`);
		}
		if (failed.length === targets.length) {
			window.showErrorMessage(`Unable to register GD32F30x SVD files: ${failed.join('; ')}`);
		}
	});
}

export function deactivate() {}
