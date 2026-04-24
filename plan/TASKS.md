# Plan

## Problem

ConcreTool-app has several outstanding correctness and UX issues:

1. **Shape Type Fixes** — The `CurbInputs` interface uses wrong field names (`curbWidth`, `gutterDepth`) that do not match the calculator.net reference formula. `StairsInputs` is missing a `platformDepth` field and uses `steps` instead of the more explicit `numberOfSteps`. This causes incorrect volume calculations for curb and stairs shapes.
2. **Manual Save Button** — The `NewEstimate` page has no way for the user to explicitly trigger a save. Auto-save is the only mechanism, which can be confusing.
3. **Client Address in PDFs** — The estimate PDF and contract PDF omit the client's full address (city, state, zip, country), making documents unprofessional and incomplete.
4. **Auto-Updater** — The current updater uses native OS dialogs, has no download progress feedback, and is not wired to a GitHub Releases publish target. Users cannot update from within the app in a friendly way.

## Solution

Implement four independent, sequential features that address each problem:

1. Rename and extend the `CurbInputs` and `StairsInputs` interfaces across types, calculations, constants, store migration, and i18n so that field names match the correct formula and all existing data migrates safely.
2. Add a `SaveOutlined` toolbar button to `NewEstimate.tsx` that calls the existing save function and reflects `isSaving` / dirty state via Ant Design `Button` props.
3. Add a `formatClientAddress` helper to both `pdfTemplate.tsx` and `contractTemplate.tsx` that concatenates all non-empty address fields and renders them below the client name.
4. Wire `electron-updater` to a GitHub Releases publish target, push all updater lifecycle events to the renderer via IPC, expose them through a typed `window.updater` bridge, install `sweetalert2`, and implement a `useAutoUpdater` hook that shows SweetAlert2 modals for availability, download progress, completion, and errors.

---

### Feature 1: Shape Type Fixes (Curb & Stairs)

The current `CurbInputs` interface has wrong fields compared to the calculator.net reference. `CurbInputs` should have: `curbDepth`, `gutterWidth`, `curbHeight`, `flagThickness`, `length` (not `curbWidth`/`gutterDepth`). `StairsInputs` needs a `platformDepth` field added and `steps` renamed to `numberOfSteps`.

  - [x] In `src/renderer/src/types/estimate.ts`, update the `CurbInputs` interface: rename field `curbWidth` to `curbDepth` and rename field `gutterDepth` to `flagThickness`. Ensure the interface has exactly: `length: DimensionInput`, `curbDepth: DimensionInput`, `curbHeight: DimensionInput`, `gutterWidth: DimensionInput`, `flagThickness: DimensionInput`.
  - [x] In `src/renderer/src/types/estimate.ts`, update the `defaultInputsForShape('curb')` factory to use the new field names with correct defaults: `curbDepth: defaultDimensionInput(6, 'in')`, `flagThickness: defaultDimensionInput(4, 'in')`. Remove any references to `curbWidth` or `gutterDepth`.
  - [x] In `src/renderer/src/types/estimate.ts`, update the `StairsInputs` interface: rename field `steps` to `numberOfSteps: DimensionInput` (or `number` — keep the same type as the old field), and add field `platformDepth: DimensionInput`.
  - [x] In `src/renderer/src/types/estimate.ts`, update the `defaultInputsForShape('stairs')` factory: use `numberOfSteps` instead of `steps`, and add `platformDepth: defaultDimensionInput(0, 'in')`.
  - [x] In `src/renderer/src/utils/calculations.ts`, update `calcVolumeCurb`: replace `inputs.curbWidth` with `inputs.curbDepth` and `inputs.gutterDepth` with `inputs.flagThickness`. Apply the corrected formula: `curbVol = toIn(length) * toIn(curbDepth) * toIn(curbHeight)` and `gutterVol = toIn(length) * toIn(gutterWidth) * toIn(flagThickness)`. Total = `(curbVol + gutterVol) / 1728` (ft³) or whatever unit conversion the function already uses.
  - [x] In `src/renderer/src/utils/calculations.ts`, update `calcVolumeStairs`: replace `inputs.steps` with `inputs.numberOfSteps`. Add platform landing volume: `platformVol = toIn(run) * toIn(platformDepth) * toIn(width)`. Final formula: `totalVol = (numberOfSteps * toIn(run) * toIn(rise) * toIn(width) + platformVol) / 1728`. Preserve existing unit-conversion helpers.
  - [x] In `src/renderer/src/utils/constants.ts`, update `SHAPE_FIELD_LABELS` (or equivalent label map) for the `curb` shape entry: `{ length: 'Length', curbDepth: 'Curb Depth', curbHeight: 'Curb Height', gutterWidth: 'Gutter Width', flagThickness: 'Flag Thickness' }`. Update the `stairs` entry: `{ numberOfSteps: 'Steps', run: 'Run', rise: 'Rise', width: 'Width', platformDepth: 'Platform Depth' }`. Remove old `curbWidth`, `gutterDepth`, and `steps` keys.
  - [x] In `src/renderer/src/store/estimateStore.ts`, inside `recalcArea()` (or whichever migration/hydration function is called on load), add a legacy-migration guard: if a saved curb area has `curbWidth` but not `curbDepth`, copy `curbWidth → curbDepth` and `gutterDepth → flagThickness`, then delete the old keys. Similarly, if a stairs area has `steps` but not `numberOfSteps`, copy `steps → numberOfSteps` and add `platformDepth: { value: 0, unit: 'in' }`.
  - [x] In `src/renderer/src/i18n/en.json`: add keys `"curbDepth": "Curb Depth"`, `"flagThickness": "Flag Thickness"`, `"numberOfSteps": "Steps"`, `"platformDepth": "Platform Depth"`. Remove old keys `"curbWidth"` and `"gutterDepth"` if present.
  - [x] In `src/renderer/src/i18n/es.json`: add keys `"curbDepth": "Profundidad de Bordillo"`, `"flagThickness": "Grosor de Banqueta"`, `"numberOfSteps": "Escalones"`, `"platformDepth": "Profundidad de Plataforma"`. Remove old keys `"curbWidth"` and `"gutterDepth"` if present.
  - [x] Build and syntax check — run `npm run build` and verify no errors
  - [x] Commit — commit all changes for this feature

---

### Feature 2: Manual Save Button

Add a save icon button to the `NewEstimate` page toolbar so the user can manually trigger a save of the current estimate.

  - [ ] Read `src/renderer/src/pages/NewEstimate.tsx` in full to locate the toolbar area (the `Space` or `Flex` row that holds action buttons like PDF, etc.) and identify which save-related function and state values are already available from `useEstimateActions`.
  - [ ] Read `src/renderer/src/hooks/useEstimateActions.ts` in full to identify: (a) the manual save function (e.g., `saveEstimate()` or `triggerSave()`), (b) the `isSaving` boolean, and (c) any `isDirty` or equivalent boolean that indicates unsaved changes.
  - [ ] In `NewEstimate.tsx`, import `SaveOutlined` from `@ant-design/icons` and `Tooltip` from `antd` if not already imported. Import the i18n `t` function if not already in scope.
  - [ ] In `NewEstimate.tsx`, add an Ant Design `<Button>` with `icon={<SaveOutlined />}` to the toolbar. Wire `onClick` to the manual save function identified in `useEstimateActions`. Set `loading={isSaving}` and `disabled={!isDirty || isSaving}` (or `disabled={!clientName}` — whichever accurately reflects "nothing to save"). Wrap the button in a `<Tooltip title={t('save')}>`.
  - [ ] In `src/renderer/src/i18n/en.json`, add `"save": "Save"` if not already present.
  - [ ] In `src/renderer/src/i18n/es.json`, add `"save": "Guardar"` if not already present.
  - [ ] Build and syntax check — run `npm run build` and verify no errors
  - [ ] Commit — commit all changes for this feature

---

### Feature 3: Client Address in PDFs

The estimate PDF and contract PDF do not show the full client address (city, state, zip, country). Add all address fields.

  - [ ] Read `src/renderer/src/types/estimate.ts` (or `src/renderer/src/types/worker.ts` — whichever defines the `Client` type) to list all address-related fields (e.g., `clientAddress`, `clientCity`, `clientState`, `clientZip`, `clientCountry`).
  - [ ] Read `src/renderer/src/utils/pdfTemplate.tsx` in full to locate the client info section (where `client.name` or `client.clientName` is rendered) and understand the existing layout (react-pdf `<View>`, `<Text>` structure).
  - [ ] Read `src/renderer/src/utils/contractTemplate.tsx` in full to locate the equivalent client info section.
  - [ ] In `src/renderer/src/utils/pdfTemplate.tsx`, add a pure helper function `formatClientAddress(client: Client): string` that filters and joins non-empty fields in order: `clientAddress`, then `[clientCity, clientState, clientZip].filter(Boolean).join(', ')`, then `clientCountry` — each group on a new line (`\n`). Return the resulting trimmed string (empty string if all fields are blank).
  - [ ] In `pdfTemplate.tsx`, within the client info block, add a `<Text>` element that renders `formatClientAddress(client)` below the client name. Apply the same text style used for other secondary client fields (e.g., phone, email). Only render the `<Text>` if `formatClientAddress(client)` is non-empty.
  - [ ] In `src/renderer/src/utils/contractTemplate.tsx`, import (or duplicate) the same `formatClientAddress` logic. Add the formatted address below the client name in the contract header with the same conditional rendering guard.
  - [ ] Build and syntax check — run `npm run build` and verify no errors
  - [ ] Commit — commit all changes for this feature

---

### Feature 4: Auto-Updater with electron-updater + GitHub Releases + SweetAlert2

Replace the current native dialog-based updater with a fully automatic SweetAlert2-based update flow that works with GitHub Releases.

  - [ ] Read `src/main/updater.ts`, `src/preload/index.ts`, `src/main/index.ts`, `src/renderer/src/types/electron.d.ts`, `electron-builder.config.ts`, and `package.json` to understand the current updater implementation, IPC channel names, and build configuration.
  - [ ] In `electron-builder.config.ts`, add a `publish` configuration entry: `publish: [{ provider: 'github', owner: 'padilladevx', repo: 'ConcreTool-releases' }]`. Place it at the top level of the config object (alongside `appId`, `directories`, etc.).
  - [ ] In `src/main/updater.ts`, set `autoUpdater.autoDownload = false` so downloads only start on explicit user confirmation. Remove any `dialog.showMessageBox` / `dialog.showErrorBox` calls. For each `autoUpdater` event, call `win.webContents.send(channel, payload)` with the following channels and payloads:
    - `checking-for-update` → channel `'updater:checking'`, no payload
    - `update-available` (info) → channel `'updater:available'`, payload `{ version: info.version, releaseNotes: info.releaseNotes }`
    - `update-not-available` → channel `'updater:not-available'`, no payload
    - `error` (err) → channel `'updater:error'`, payload `{ message: err.message }`
    - `download-progress` (progress) → channel `'updater:progress'`, payload `{ percent: progress.percent, bytesPerSecond: progress.bytesPerSecond, total: progress.total, transferred: progress.transferred }`
    - `update-downloaded` → channel `'updater:downloaded'`, no payload
  - [ ] In `src/main/updater.ts` (or `src/main/index.ts` if IPC handlers are centralized there), add two `ipcMain.handle` (or `ipcMain.on`) handlers:
    - `'updater:start-download'` → calls `autoUpdater.downloadUpdate()`
    - `'updater:restart'` → calls `autoUpdater.quitAndInstall(false, true)`
  - [ ] In `src/preload/index.ts`, add an `updater` namespace to `contextBridge.exposeInMainWorld`. It must expose:
    - `onChecking(cb: () => void)` — `ipcRenderer.on('updater:checking', cb)`
    - `onAvailable(cb: (info: { version: string; releaseNotes: string }) => void)` — `ipcRenderer.on('updater:available', (_, data) => cb(data))`
    - `onNotAvailable(cb: () => void)` — `ipcRenderer.on('updater:not-available', cb)`
    - `onError(cb: (err: { message: string }) => void)` — `ipcRenderer.on('updater:error', (_, data) => cb(data))`
    - `onProgress(cb: (progress: { percent: number; bytesPerSecond: number; total: number; transferred: number }) => void)` — `ipcRenderer.on('updater:progress', (_, data) => cb(data))`
    - `onDownloaded(cb: () => void)` — `ipcRenderer.on('updater:downloaded', cb)`
    - `startDownload()` — `ipcRenderer.invoke('updater:start-download')`
    - `restart()` — `ipcRenderer.invoke('updater:restart')`
  - [ ] In `src/renderer/src/types/electron.d.ts`, add an `updater` property to the `Window` interface (or the existing `ElectronAPI` type) with the full typed signature matching all eight methods exposed in the preload bridge above.
  - [ ] Run `npm install sweetalert2` in the project root to add `sweetalert2` as a runtime dependency. Verify it appears in `package.json` under `dependencies`.
  - [ ] Create `src/renderer/src/hooks/useAutoUpdater.ts` as a React hook (`export function useAutoUpdater(): void`). The hook must:
    - On mount, register all `window.updater.on*` listeners via `useEffect`.
    - `onAvailable({ version })`: call `Swal.fire({ title: 'Update Available', text: \`Version ${version} is available. Update now?\`, icon: 'info', showCancelButton: true, confirmButtonText: 'Update', cancelButtonText: 'Later' })`. If `result.isConfirmed`, call `window.updater.startDownload()` and immediately open a non-dismissible progress modal: `Swal.fire({ title: 'Downloading...', html: '0%', allowOutsideClick: false, allowEscapeKey: false, didOpen: () => Swal.showLoading() })`.
    - `onProgress({ percent })`: if the progress Swal is open, call `Swal.update({ html: \`${Math.round(percent)}%\` })` to update the displayed percentage in real time.
    - `onDownloaded()`: close any open Swal, then call `Swal.fire({ title: 'Ready to Install', text: 'The update has been downloaded. Restart now?', icon: 'success', confirmButtonText: 'Restart', showCancelButton: true, cancelButtonText: 'Later' })`. If `result.isConfirmed`, call `window.updater.restart()`.
    - `onError({ message })`: close any open Swal, then call `Swal.fire({ title: 'Update Error', text: message, icon: 'error' })`.
    - On unmount cleanup, call `ipcRenderer.removeAllListeners` for each `updater:*` channel (or store the listener refs returned by each `on*` call and remove them individually if the preload exposes a way to do so — otherwise document the limitation).
  - [ ] In `src/renderer/src/App.tsx`, import `useAutoUpdater` from `../hooks/useAutoUpdater` and call `useAutoUpdater()` at the top level of the `App` component so it runs for the entire app lifetime.
  - [ ] Build and syntax check — run `npm run build` and verify no errors
  - [ ] Commit — commit all changes for this feature
