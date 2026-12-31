'use strict';

const fs = require('fs');
const path = require('path');
const { XMLParser, XMLValidator } = require('fast-xml-parser');

const root = path.join(__dirname, '..');
const dataDir = path.join(root, 'data');
const { findSvdFile } = require(path.join(root, 'out', 'deviceMapping.js'));
const devices = require('./devices.js');

const SVD_FILES = ['GD32F30x_CL.svd', 'GD32F30x_HD.svd', 'GD32F30x_XD.svd'];
// Register names exactly as in the unmodified vendor files (DFP 2.6.0), including
// the vendor's own quirks: DAC register "DOUT0_L12DH" (displayName OUT0_L12DH).
const DAC_REGISTERS = [
	'CTL', 'SWT',
	'OUT0_R12DH', 'DOUT0_L12DH', 'OUT0_R8DH',
	'OUT1_R12DH', 'OUT1_L12DH', 'OUT1_R8DH',
	'DACC_R12DH', 'DACC_L12DH', 'DACC_R8DH',
	'DAC0_DO', 'DAC1_DO',
];

const parser = new XMLParser({
	ignoreAttributes: false,
	attributeNamePrefix: '@_',
	parseTagValue: false,
	parseAttributeValue: false,
	isArray: (name) => ['peripheral', 'register', 'field', 'interrupt'].includes(name),
});

let failures = 0;
function check(condition, message) {
	if (!condition) {
		failures++;
		console.error(`  FAIL: ${message}`);
	}
}

function checkSvdFile(file) {
	const text = fs.readFileSync(path.join(dataDir, file), 'utf8');
	const valid = XMLValidator.validate(text);
	check(valid === true, `${file}: invalid XML (${JSON.stringify(valid)})`);
	if (valid !== true) {
		return;
	}
	check(!/^\s+<\?xml/.test(text), `${file}: leading whitespace before <?xml`);

	const device = parser.parse(text).device;
	const peripherals = device.peripherals.peripheral;
	const peripheralNames = new Set(peripherals.map((p) => p.name));
	check(peripheralNames.size === peripherals.length, `${file}: duplicate peripheral names`);

	for (const peripheral of peripherals) {
		const derivedFrom = peripheral['@_derivedFrom'];
		if (derivedFrom) {
			check(peripheralNames.has(derivedFrom), `${file}: ${peripheral.name} derivedFrom unknown peripheral ${derivedFrom}`);
		}
		const registers = peripheral.registers ? peripheral.registers.register : [];
		const registerNames = new Set();
		for (const register of registers) {
			check(!registerNames.has(register.name), `${file}: ${peripheral.name}: duplicate register ${register.name}`);
			registerNames.add(register.name);

			const fields = register.fields ? register.fields.field : [];
			const fieldNames = new Set();
			const usedBits = new Map();
			for (const field of fields) {
				check(!fieldNames.has(field.name), `${file}: ${peripheral.name}.${register.name}: duplicate field ${field.name}`);
				fieldNames.add(field.name);

				const offset = Number(field.bitOffset);
				const width = Number(field.bitWidth);
				if (!Number.isInteger(offset) || !Number.isInteger(width) || width <= 0 || offset < 0 || offset + width > 32) {
					check(false, `${file}: ${peripheral.name}.${register.name}.${field.name}: bad bit range ${field.bitOffset}/${field.bitWidth}`);
					continue;
				}
				for (let bit = offset; bit < offset + width; bit++) {
					if (usedBits.has(bit)) {
						check(false, `${file}: ${peripheral.name}.${register.name}: ${field.name} overlaps ${usedBits.get(bit)} at bit ${bit}`);
						break;
					}
					usedBits.set(bit, field.name);
				}
			}
		}
	}

	const dac = peripherals.find((p) => p.name === 'DAC');
	check(!!dac, `${file}: DAC peripheral not found`);
	if (dac) {
		const names = (dac.registers ? dac.registers.register : []).map((r) => r.name);
		check(JSON.stringify(names) === JSON.stringify(DAC_REGISTERS),
			`${file}: DAC registers differ from expected list: ${names.join(', ')}`);
	}
}

function checkMapping() {
	let deviceCount = 0;
	for (const [file, list] of Object.entries(devices)) {
		for (const device of list) {
			deviceCount++;
			check(findSvdFile(device) === file, `mapping ${device}: expected ${file}, got ${findSvdFile(device)}`);
			check(findSvdFile(`${device}T6`) === file, `mapping ${device}T6: expected ${file}, got ${findSvdFile(`${device}T6`)}`);
		}
	}
	check(deviceCount === 40, `expected 40 devices from DFP 2.6.0, got ${deviceCount}`);
	check(findSvdFile('GD32F303RDT6') === undefined, 'GD32F303RDT6 does not exist in DFP 2.6.0 and must not match');
	check(findSvdFile('STM32F103C8T6') === undefined, 'STM32F103C8T6 must not match');
}

console.log('Checking SVD data files...');
for (const file of SVD_FILES) {
	console.log(`  ${file}`);
	checkSvdFile(file);
}
console.log('Checking device -> SVD mapping (40 devices from DFP 2.6.0)...');
checkMapping();

if (failures > 0) {
	console.error(`\n${failures} check(s) failed`);
	process.exit(1);
}
console.log('All SVD and mapping checks passed');
