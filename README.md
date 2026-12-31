# GD32F30x SVD Support Pack (Cortex-Debug / MCU-Debug)

Device support pack (SVD definitions) for the GD32F30x family for the [Cortex-Debug](https://marketplace.visualstudio.com/items?itemName=marus25.cortex-debug) extension and its successor [MCU-Debug](https://marketplace.visualstudio.com/items?itemName=mcu-debug.mcu-debug) for Visual Studio Code.

## Requirements

- A debugger extension: [Cortex-Debug](https://marketplace.visualstudio.com/items?itemName=marus25.cortex-debug) v0.3.0 or later (tested with 1.12.1 and 1.13.1) **or** [MCU-Debug](https://marketplace.visualstudio.com/items?itemName=mcu-debug.mcu-debug) (tested with 0.2.3). The pack registers its SVD files with whichever of `marus25.cortex-debug`, `mcu-debug.mcu-debug` and `mcu-debug.peripheral-viewer` is installed.
- Cortex-Debug 1.6 and later and MCU-Debug display peripherals through the [Peripheral Viewer](https://marketplace.visualstudio.com/items?itemName=mcu-debug.peripheral-viewer) extension (a dependency of Cortex-Debug, part of the MCU-Debug extension pack).

## Usage

Set the device in your `launch.json` debug configuration (`type: "cortex-debug"` or `type: "mcu-debug"`) to a GD32F30x device name from the GigaDevice DFP or to a full ordering code, e.g. `GD32F303RET6`:

```json
{
    "type": "cortex-debug",
    "request": "launch",
    "name": "GD32F303RE",
    "device": "GD32F303RET6",
    "deviceName": "GD32F303RET6",
    "servertype": "openocd",
    "runToEntryPoint": "main"
}
```

- `device` is the Cortex-Debug / MCU-Debug device identifier.
- `deviceName` is the key the Peripheral Viewer uses to look up an SVD from a device support pack (default setting `mcu-debug.peripheral-viewer.deviceConfig` = `deviceName`). If you prefer, set `"mcu-debug.peripheral-viewer.deviceConfig": "device"` in your settings and only use `device`.

This pack registers its SVD files with the installed debugger extensions when a debug session is resolved. The device value is matched against the patterns below (the first match wins) and the selected SVD file is passed to the peripheral viewer. Setting `svdFile` (Cortex-Debug / MCU-Debug) or `svdPath` (Peripheral Viewer) explicitly in `launch.json` overrides the automatic selection.

### Device → SVD mapping

| `device` pattern (case-insensitive) | SVD file | Devices (DFP 2.6.0) |
|---|---|---|
| `^GD32F303[CRVZ][BCE]` | `data/GD32F30x_HD.svd` | GD32F303xB / xC / xE (packages C, R, V, Z) |
| `^GD32F303[CRVZ][GIK]` | `data/GD32F30x_XD.svd` | GD32F303xG / xI / xK (packages C, R, V, Z) |
| `^GD32F30[57][A-Z]{2}` | `data/GD32F30x_CL.svd` | GD32F305 / GD32F307 (all packages and densities) |

The patterns are not anchored at the end, so both the DFP device names (`GD32F303RE`) and full ordering codes (`GD32F303RET6`) are accepted.

## SVD data

The SVD files in `data/` are the **unmodified** originals from the official GigaDevice `GD32F30x_DFP` 2.6.0 pack (release date 2025-08-20):

| | |
|---|---|
| Source archive | `GD32F30x_Addon_V2.6.0.7z` (GigaDevice AddOn V2.6.0; used copy SHA-256 `283a646caf316c019415331e1e8f29973c9153255e07a08e3e9880f9e4dc7871`). It contains a nested `GD32F30x_Addon_V2.6.0/GD32F30x_Addon_V2.6.0.7z` with SHA-256 `20e4cdf3438937d2c2b2e58b171f02e61bfd030c363d5b9ac8d9afd6b65a3779` (matching the bundled `SHA256.txt`) |
| Pack inside the archive | `GD32F30x_Addon_V2.6.0/Keil/Keil5/GigaDevice.GD32F30x_DFP.2.6.0.pack` |
| SVD files | `SVD/GD32F30x_CL.svd`, `SVD/GD32F30x_HD.svd`, `SVD/GD32F30x_XD.svd` |
| Licensing | The pack has no license file; the AddOn archive ships GigaDevice's `SOFTWARE LICENSE AGREEMENT SLA-GD0006-version1.1.pdf`. The SVD files remain the property of GigaDevice and are bundled here for use with Cortex-Debug / MCU-Debug; the MIT license of this extension covers only the extension code (see [License](#license)) |

Note: the public pack index (`keil.com/pack/index.pidx`) and the pdsc at <https://gd32mcu.com/data/documents/pack/> list `GD32F30x_DFP` up to 2.2.1; the 2.6.0 pack is distributed inside the `GD32F30x_Addon_V2.6.0.7z` archive (which bundles DFP 2.1.0 … 2.6.0).

The files are shipped exactly as GigaDevice provides them — the device-to-SVD mapping above (40 devices) matches the DFP 2.6.0 pdsc and no edits are made to the vendor data. Known vendor quirks kept as-is:

- `DAC` register at 0x0C is named `DOUT0_L12DH` (its displayName is `OUT0_L12DH`; sibling registers are `OUT0_R12DH`, `OUT0_R8DH`, `OUT1_*`).
- `DAC` register `OUT1_R8DH` (0x1C) has a data field named `DAC1_DH`, while the other `OUT1_*` registers use `OUT1_DH`.

SHA-256 checksums of the bundled files (compare with `SVD/*.svd` from `GigaDevice.GD32F30x_DFP.2.6.0.pack`):

| File | Size | SHA-256 |
|---|---|---|
| `data/GD32F30x_CL.svd` | 1 334 894 B | `64adc601aa34573698b6a88e870837ad662c6cf827a6222d3a39b12e646d7c83` |
| `data/GD32F30x_HD.svd` | 1 135 384 B | `168843f7f2438cc10c3722f3a37039fd6187e1cedac4e014020683bc681d6061` |
| `data/GD32F30x_XD.svd` | 1 135 387 B | `128efe8d3b43be6d9c0f4b21132fc2c2b5b1faac9f6342bcbf20fe2b2cf60db8` |

The previous 1.0.0 package (built 2024-11-27) contained older SVD files from `GD32F30x_DFP` 2.2.1 (CL and HD originals) and an HD-based XD variant; 1.1.0 is the first release that ships the `GD32F30x_DFP` 2.6.0 files. `npm test` (`scripts/check-svd.js`) verifies the SVD structure and the device mapping.

## Build

Requirements: Node.js 22.13+ (or 24+), tested with Node 26, and npm.

```bash
npm ci
npm run compile
npm run lint
npm test
npm run package      # -> cortex-debug-dp-gd32f30x-<version>.vsix
```

`npm test` runs SVD integrity and device-mapping checks (`scripts/check-svd.js`) plus smoke tests of the extension entry point (`scripts/smoke-test.js`).

To run the extension from source, open this folder in VS Code and press `F5` to start an Extension Development Host.

## License

[MIT](LICENSE) © Michal Protasowicki. The SVD files in `data/` originate from GigaDevice's GD32F30x_DFP 2.6.0 pack (see [SVD data](#svd-data)).

