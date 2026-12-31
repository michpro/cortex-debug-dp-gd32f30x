'use strict';

const assert = require('assert');
const path = require('path');
const Module = require('module');

const root = path.join(__dirname, '..');
const outDir = path.join(root, 'out');
const devices = require('./devices.js');
const expectedFiles = ['GD32F30x_HD.svd', 'GD32F30x_XD.svd', 'GD32F30x_CL.svd'];

const CORTEX = 'marus25.cortex-debug';
const MCU = 'mcu-debug.mcu-debug';
const VIEWER = 'mcu-debug.peripheral-viewer';

function loadExtension(vscodeMock) {
	const originalLoad = Module._load;
	Module._load = function (request) {
		if (request === 'vscode') {
			return vscodeMock;
		}
		return originalLoad.apply(this, arguments);
	};
	try {
		for (const file of ['extension.js', 'deviceMapping.js']) {
			delete require.cache[require.resolve(path.join(outDir, file))];
		}
		return require(path.join(outDir, 'extension.js'));
	} finally {
		Module._load = originalLoad;
	}
}

function makeVscodeMock(extensionsById) {
	const messages = [];
	return {
		messages,
		vscode: {
			extensions: {
				getExtension: (id) => extensionsById[id],
			},
			window: {
				showErrorMessage: (message) => {
					messages.push(message);
					return Promise.resolve(undefined);
				},
			},
		},
	};
}

function makeRegistry() {
	const registered = [];
	return {
		registered,
		api: {
			registerSVDFile: (expression, file) => registered.push({ expression, file }),
		},
	};
}

function assertRegisteredFiles(registered) {
	assert.deepStrictEqual(
		registered.map((entry) => path.relative(root, entry.file)),
		expectedFiles.map((file) => path.join('data', file)),
	);
	for (const entry of registered) {
		assert.ok(entry.expression instanceof RegExp, 'registered expressions should be regular expressions');
		assert.ok(!entry.expression.global, 'registered expressions must not use the g flag (RegExp.test is stateful then)');
	}
}

function assertMappings(registered) {
	for (const [file, list] of Object.entries(devices)) {
		for (const device of list) {
			const hit = registered.find((entry) => entry.expression.test(device));
			assert.ok(hit, `no registered pattern matches ${device}`);
			assert.strictEqual(path.basename(hit.file), file, `${device} -> ${path.basename(hit.file)}, expected ${file}`);
		}
	}
}

async function withCapturedConsoleError(run) {
	const originalError = console.error;
	const errors = [];
	console.error = (...args) => errors.push(args.join(' '));
	try {
		await run(errors);
	} finally {
		console.error = originalError;
	}
}

async function testRegistersWithCortexDebug() {
	const cortex = makeRegistry();
	const { vscode, messages } = makeVscodeMock({
		[CORTEX]: { activate: () => Promise.resolve(cortex.api) },
	});
	const ext = loadExtension(vscode);

	const result = ext.activate({ extensionPath: root });
	assert.ok(result && typeof result.then === 'function', 'activate() must return a thenable so VS Code waits for registration');
	await result;

	assert.deepStrictEqual(messages, []);
	assertRegisteredFiles(cortex.registered);
	assertMappings(cortex.registered);

	const { findSvdFile } = require(path.join(outDir, 'deviceMapping.js'));
	for (const [file, list] of Object.entries(devices)) {
		for (const device of list) {
			assert.strictEqual(findSvdFile(device), file);
		}
	}
}

async function testRegistersWithMcuDebugAndViewer() {
	const mcu = makeRegistry();
	const viewer = makeRegistry();
	const { vscode, messages } = makeVscodeMock({
		[MCU]: { activate: () => Promise.resolve(mcu.api) },
		[VIEWER]: { activate: () => Promise.resolve(viewer.api) },
	});
	const ext = loadExtension(vscode);

	await ext.activate({ extensionPath: root });

	assert.deepStrictEqual(messages, []);
	assertRegisteredFiles(mcu.registered);
	assertRegisteredFiles(viewer.registered);
	assertMappings(viewer.registered);
}

async function testRegistersWithAllTargets() {
	const cortex = makeRegistry();
	const mcu = makeRegistry();
	const viewer = makeRegistry();
	const { vscode, messages } = makeVscodeMock({
		[CORTEX]: { activate: () => Promise.resolve(cortex.api) },
		[MCU]: { activate: () => Promise.resolve(mcu.api) },
		[VIEWER]: { activate: () => Promise.resolve(viewer.api) },
	});
	const ext = loadExtension(vscode);

	await ext.activate({ extensionPath: root });

	assert.deepStrictEqual(messages, []);
	for (const registry of [cortex, mcu, viewer]) {
		assertRegisteredFiles(registry.registered);
	}
}

async function testMissingSupportExtensions() {
	const { vscode, messages } = makeVscodeMock({});
	const ext = loadExtension(vscode);

	const result = ext.activate({ extensionPath: root });
	assert.strictEqual(result, undefined);
	assert.strictEqual(messages.length, 1);
	assert.match(messages[0], /Cortex-Debug or MCU-Debug is required/);
}

async function testActivationFailure() {
	await withCapturedConsoleError(async (errors) => {
		const { vscode, messages } = makeVscodeMock({
			[CORTEX]: { activate: () => Promise.reject(new Error('boom')) },
		});
		const ext = loadExtension(vscode);

		await ext.activate({ extensionPath: root });

		assert.strictEqual(messages.length, 1);
		assert.match(messages[0], /Unable to register GD32F30x SVD files: Cortex-Debug: boom/);
		assert.ok(errors.some((line) => line.includes('Unable to register SVD files with Cortex-Debug')), 'error should be logged');
	});
}

async function testPartialFailure() {
	await withCapturedConsoleError(async (errors) => {
		const viewer = makeRegistry();
		const { vscode, messages } = makeVscodeMock({
			[CORTEX]: { activate: () => Promise.reject(new Error('boom')) },
			[VIEWER]: { activate: () => Promise.resolve(viewer.api) },
		});
		const ext = loadExtension(vscode);

		await ext.activate({ extensionPath: root });

		assert.deepStrictEqual(messages, [], 'no error dialog when at least one target succeeded');
		assertRegisteredFiles(viewer.registered);
		assert.ok(errors.length > 0, 'partial failure should be logged');
	});
}

async function testMissingApiMethod() {
	await withCapturedConsoleError(async () => {
		const { vscode, messages } = makeVscodeMock({
			[CORTEX]: { activate: () => Promise.resolve({}) },
		});
		const ext = loadExtension(vscode);

		await ext.activate({ extensionPath: root });

		assert.strictEqual(messages.length, 1);
		assert.match(messages[0], /does not provide registerSVDFile/);
	});
}

const tests = [
	testRegistersWithCortexDebug,
	testRegistersWithMcuDebugAndViewer,
	testRegistersWithAllTargets,
	testMissingSupportExtensions,
	testActivationFailure,
	testPartialFailure,
	testMissingApiMethod,
];

(async () => {
	let failed = 0;
	for (const test of tests) {
		try {
			await test();
			console.log(`  ok   ${test.name}`);
		} catch (error) {
			failed++;
			console.error(`  FAIL ${test.name}: ${error.message}`);
		}
	}
	if (failed > 0) {
		console.error(`\n${failed} smoke test(s) failed`);
		process.exit(1);
	}
	console.log('All extension smoke tests passed');
})();
