# Change Log

## [1.1.0] - 2026-12-31

### Fixed

- `activate()` now returns a promise, so VS Code waits until the SVD files are registered with the debugger extensions.
- Activation errors are logged and shown to the user instead of being silently ignored.
- Added a check for Cortex-Debug versions without `registerSVDFile` (v0.3.0 or later is required).
- Device patterns cleaned up (`^GD32F303[CRVZ][BCE]`, `^GD32F303[CRVZ][GIK]`, `^GD32F30[57][A-Z]{2}`); the mapping itself is unchanged and verified against GigaDevice GD32F30x DFP 2.6.0 (40 devices).

### Changed

- SVD data: the bundled SVD files are now the original, unmodified files from GigaDevice `GD32F30x_DFP` 2.6.0 (bundled in `GD32F30x_Addon_V2.6.0.7z`); the previously published 1.0.0 package contained older `GD32F30x_DFP` 2.2.1 files. Vendor quirks are kept as-is (see the SVD data section in README.md).
- Build: removed the deprecated `vscode` npm package and the `postinstall` script; added `@types/vscode`, updated TypeScript, `@types/node` and tooling — `npm ci` now works from a clean checkout.
- Replaced TSLint with ESLint; added `npm run lint`, `npm test` (SVD checks and extension smoke tests) and `npm run package` scripts.
- Added compatibility with MCU-Debug (`mcu-debug.mcu-debug`) and the shared MCU Peripheral Viewer (`mcu-debug.peripheral-viewer`): the same mappings are registered with every installed target (`marus25.cortex-debug`, `mcu-debug.mcu-debug`, `mcu-debug.peripheral-viewer`), and the extension activates on `onDebugResolve:mcu-debug` as well. The hard `marus25.cortex-debug` extension dependency was removed so the pack can be used with MCU-Debug alone.
- Added `LICENSE` (MIT) and `repository`, `bugs`, `homepage` metadata.
- README rewritten (usage, device mapping, SVD provenance, build instructions).
- `.vscodeignore` updated: `.megamemory/`, `docs/`, `scripts/`, VSIX files and working documents are no longer packaged.
- VSIX rebuilt with the updated SVD data.

## [1.0.0]

- Initial release