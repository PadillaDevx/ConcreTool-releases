# Plan

## Problem

The current concrete calculation system is hard-coded to a single geometry: **rectangular slabs** (length × width × thickness). The `ConcreteSubSection` type has fixed `length`, `width`, and `thickness` fields, and all volume calculations use those three values exclusively. This makes it impossible to calculate concrete for circular footings, hollow cylinders (tube/pier), staircases, or curb-and-gutter pours without manual workarounds.

The `ConcreteSection` component renders a static row layout with fixed column headers ("Length / Width / Thickness / SqFt") that cannot adapt to other shapes. The `recalcArea()` function in `estimateStore.ts` hard-codes the rectangular formula for every sub-section and applies a non-configurable static 20% waste factor (`yardsPlus20`) invisibly inside the `concretePrice` block — the user has no control over it. There is no `DimensionInput` concept: every measurement is stored as a raw number in a global unit system, making per-input unit selection impossible.

Additionally, the codebase has accumulated dead code: unused imports, inline math duplicated between the store and `calculations.ts`, helper functions defined but never called (`areaFromInput`), and `console.log` statements left in production paths. The `calcDemolition` function is defined but bypassed with inlined arithmetic in the store.

---

## Solution

Refactor the concrete calculation model to support five geometry types — **rectangular, circular, tube, stairs, curb** — using a discriminated-union approach. Each `ConcreteSubSection` carries a `shapeType` field and a typed `inputs` bag specific to that shape. Every dimension field becomes a `DimensionInput { value, unit }` object so the user can specify measurement units independently per field (`ft`, `in`, `m`, `cm`).

A `wastePercent` field is added to `ConcreteSection`, replacing the hidden static 20% factor. Volume is accumulated as `totalVolumeFt3` (sum of all sub-sections), converted to `yd³`, then inflated by `wastePercent` to produce `totalYards`. Legacy saved estimates are migrated in-place inside `recalcArea()` the first time they load, preserving backward compatibility with no data loss.

New pure calculation functions (`calcVolumeByShape`, `calcVolumeRectangular`, `calcVolumeCircular`, `calcVolumeTube`, `calcVolumeStairs`, `calcVolumeCurb`, `ft3ToYd3`, `applyWaste`) are added to `calculations.ts`. Unit converters (`convertToFeet`, `convertFromFeet`) are added to `units.ts`. Two new UI sub-components (`DimensionField.tsx`, `ShapeInputRow.tsx`) handle the dynamic, shape-aware input rendering. A full project-wide refactor removes all dead code, consolidates duplicated patterns, and updates the README.

---

### Feature 1: TypeScript Types

Add new geometry-related types and update the existing estimate type model to support multi-shape concrete sections. This feature is the foundation for all subsequent features — no functional code runs yet, only type definitions and default factories change.

- [x] In `src/renderer/src/types/estimate.ts`, add `export type ShapeType = 'rectangular' | 'circular' | 'tube' | 'stairs' | 'curb'`
- [x] In `src/renderer/src/types/estimate.ts`, add `export type MeasureUnit = 'ft' | 'in' | 'm' | 'cm'`
- [x] In `src/renderer/src/types/estimate.ts`, add `export interface DimensionInput { value: number; unit: MeasureUnit }`
- [x] In `src/renderer/src/types/estimate.ts`, add `export interface RectangularInputs` with fields `length`, `width`, `thickness` all typed as `DimensionInput`
- [x] In `src/renderer/src/types/estimate.ts`, add `export interface CircularInputs` with fields `diameter: DimensionInput` and `height: DimensionInput`
- [x] In `src/renderer/src/types/estimate.ts`, add `export interface TubeInputs` with fields `outerDiameter: DimensionInput`, `innerDiameter: DimensionInput`, `height: DimensionInput`
- [x] In `src/renderer/src/types/estimate.ts`, add `export interface StairsInputs` with fields `steps: number` (integer, no unit), `run: DimensionInput`, `rise: DimensionInput`, `width: DimensionInput`
- [x] In `src/renderer/src/types/estimate.ts`, add `export interface CurbInputs` with fields `length`, `curbHeight`, `curbWidth`, `gutterWidth`, `gutterDepth` all typed as `DimensionInput`
- [x] In `src/renderer/src/types/estimate.ts`, add `export type AnyShapeInputs = RectangularInputs | CircularInputs | TubeInputs | StairsInputs | CurbInputs`
- [x] Update `ConcreteSubSection` interface: add `shapeType: ShapeType`, `inputs: AnyShapeInputs`, `quantity: number`, `volumeFt3: number`; make legacy fields optional (`length?: number`, `width?: number`, `thickness?: number`, `sqFt?: number`)
- [x] Update `ConcreteSection` interface: add `wastePercent: number` and `totalVolumeFt3: number`; make legacy top-level fields optional (`length?: number`, `width?: number`, `thickness?: number`)
- [x] Add `export const defaultDimensionInput = (value = 0, unit: MeasureUnit = 'ft'): DimensionInput => ({ value, unit })`
- [x] Add `export const defaultRectangularInputs = (): RectangularInputs` returning `{ length: defaultDimensionInput(0,'ft'), width: defaultDimensionInput(0,'ft'), thickness: defaultDimensionInput(4,'in') }`
- [x] Add `export const defaultInputsForShape = (shape: ShapeType): AnyShapeInputs` as a switch dispatcher returning the correct default inputs bag for each of the five shapes
- [x] Update `defaultConcreteSubSection(n = 1)` to return an object with `shapeType: 'rectangular'`, `inputs: defaultRectangularInputs()`, `quantity: 1`, `volumeFt3: 0`, `yards: 0`
- [x] Update `defaultConcreteSection()` to include `wastePercent: 0` and `totalVolumeFt3: 0`; use `defaultConcreteSubSection(1)` for the initial sub-section
- [x] Build and syntax check — run `npm run build` and verify no errors
- [ ] Commit — commit all changes for this feature

---

### Feature 2: Unit Conversion Helpers

Extend `units.ts` with two new exported conversion functions that normalize any per-input unit to internal feet and back. These functions will be imported by `calculations.ts` and the store.

- [ ] In `src/renderer/src/utils/units.ts`, confirm the `FT_TO_M` constant exists with value `0.3048`; add it if missing
- [ ] In `src/renderer/src/utils/units.ts`, add `export const convertToFeet = (value: number, unit: MeasureUnit): number` with a switch over `'ft' | 'in' | 'm' | 'cm'`; `'ft'` returns value as-is, `'in'` divides by 12, `'m'` divides by `FT_TO_M`, `'cm'` divides by `(FT_TO_M * 100)`
- [ ] In `src/renderer/src/utils/units.ts`, add `export const convertFromFeet = (feet: number, unit: MeasureUnit): number` with the inverse operations
- [ ] Import `MeasureUnit` from `../types/estimate` in `units.ts` so the functions are strongly typed (or re-export `MeasureUnit` from `units.ts` if it becomes the single source of truth — align with the decision made in Feature 1)
- [ ] Verify that `convertToFeet(4, 'in')` returns `0.3333...` (4 in = 1/3 ft), `convertToFeet(1, 'm')` returns `≈3.2808`, `convertToFeet(1, 'cm')` returns `≈0.03281`, and `convertToFeet(5, 'ft')` returns `5` — manually trace through the logic
- [ ] Build and syntax check — run `npm run build` and verify no errors
- [ ] Commit — commit all changes for this feature

---

### Feature 3: Shape Volume Calculations

Add all shape-specific volume functions and helper converters to `calculations.ts`. All new functions are pure (no side effects) and operate on already-typed inputs from `types/estimate.ts`.

- [ ] In `src/renderer/src/utils/calculations.ts`, import `convertToFeet` from `../utils/units` and import the five shape input bag types (`RectangularInputs`, `CircularInputs`, `TubeInputs`, `StairsInputs`, `CurbInputs`) plus `ConcreteSubSection` from `../types/estimate`
- [ ] Add private helper `const toFt = (d: DimensionInput): number => convertToFeet(d.value, d.unit)` at the top of the new section
- [ ] Add `export const calcVolumeRectangular = (inputs: RectangularInputs): number` — computes `toFt(length) * toFt(width) * toFt(thickness)`, wrapped in `round2`
- [ ] Add `export const calcVolumeCircular = (inputs: CircularInputs): number` — computes `Math.PI * (toFt(diameter) / 2)^2 * toFt(height)`, wrapped in `round2`
- [ ] Add `export const calcVolumeTube = (inputs: TubeInputs): number` — computes `Math.PI * ((toFt(outerDiameter)/2)^2 - (toFt(innerDiameter)/2)^2) * toFt(height)`, wrapped in `round2`
- [ ] Add `export const calcVolumeStairs = (inputs: StairsInputs): number` — computes `inputs.steps * toFt(run) * toFt(rise) * toFt(width)`, wrapped in `round2`
- [ ] Add `export const calcVolumeCurb = (inputs: CurbInputs): number` — computes `curbVol + gutterVol` where `curbVol = toFt(length) * toFt(curbWidth) * toFt(curbHeight)` and `gutterVol = toFt(length) * toFt(gutterWidth) * toFt(gutterDepth)`, wrapped in `round2`
- [ ] Add `export const calcVolumeByShape = (sub: ConcreteSubSection): number` — switch dispatcher over `sub.shapeType` calling the corresponding calc function, then multiplies by `sub.quantity ?? 1` and wraps in `round2`
- [ ] Add `export const ft3ToYd3 = (ft3: number): number => round2(ft3 / 27)`
- [ ] Add `export const applyWaste = (yd3: number, wastePercent: number): number => round2(yd3 * (1 + (wastePercent || 0) / 100))`
- [ ] Verify `calcTotalSqFt` and `calcTotalYards` are **not removed** — they are still used for demolition and labor calculations
- [ ] Confirm `round2` is defined once at the top of `calculations.ts` and not duplicated elsewhere
- [ ] Build and syntax check — run `npm run build` and verify no errors
- [ ] Commit — commit all changes for this feature

---

### Feature 4: Store Updates

Update `recalcArea()` in `estimateStore.ts` to dispatch volume calculations by shape type, apply the user-controlled `wastePercent`, migrate legacy records on load, and remove the hidden static 20% waste factor.

- [ ] In `src/renderer/src/store/estimateStore.ts`, add imports for `calcVolumeByShape`, `ft3ToYd3`, `applyWaste` from `../utils/calculations`
- [ ] Add import for `convertToFeet` from `../utils/units`
- [ ] Add imports for `RectangularInputs`, `defaultConcreteSubSection`, `defaultInputsForShape` from `../types/estimate`
- [ ] In `recalcArea()`, replace the existing rectangular-only concrete sub-section loop with a new loop that: (a) checks `if (!sub.shapeType)` and migrates legacy records in-place by setting `sub.shapeType = 'rectangular'`, building `sub.inputs` from the legacy `sub.length`, `sub.width`, `sub.thickness` optional fields, and setting `sub.quantity = 1`; (b) calls `sub.volumeFt3 = calcVolumeByShape(sub)`; (c) sets `sub.yards = ft3ToYd3(sub.volumeFt3)`; (d) accumulates `totalVolumeFt3`
- [ ] In the same loop, accumulate `totalSqFt` only for `shapeType === 'rectangular'` sub-sections using `calcTotalSqFt(convertToFeet(...), convertToFeet(...))` on the rectangular inputs — needed for labor cost
- [ ] After the loop, compute `totalCalcYards = applyWaste(ft3ToYd3(totalVolumeFt3), area.concrete.wastePercent ?? 0)`
- [ ] Assign `area.concrete.totalVolumeFt3`, `area.concrete.totalSqFt`, and `area.concrete.totalYards` (using `manualYards` override if `useManualYards` is true)
- [ ] Remove the `yardsPlus20 = Math.ceil(yards * 1.2 * 100) / 100` line and update `area.concretePrice.concreteTotal` to use `area.concrete.totalYards` directly via `calcConcretePrice(area.concrete.totalYards, area.concretePrice.pricePerYard)`
- [ ] Update `addConcreteSubSection` action to call `defaultConcreteSubSection(n)` instead of manually constructing the object inline
- [ ] Update `updateConcreteSubSection` action: when `data.shapeType` is provided and differs from the current `sub.shapeType`, set `sub.shapeType = data.shapeType` and reset `sub.inputs = defaultInputsForShape(data.shapeType)` before applying any other changes; otherwise apply `Object.assign(sub, data)` as before
- [ ] Remove any now-unused imports from `estimateStore.ts` (e.g., `calcTotalYards` if no longer called directly in the store)
- [ ] Build and syntax check — run `npm run build` and verify no errors
- [ ] Commit — commit all changes for this feature

---

### Feature 5: UI — New Components and ConcreteSection Refactor

Create two new UI sub-components and refactor `ConcreteSection.tsx` to use dynamic, shape-aware rows. Add the required label constants to `constants.ts`.

- [ ] In `src/renderer/src/utils/constants.ts`, add `export const SHAPE_LABELS: Record<ShapeType, string>` mapping each of the five shape keys to their display names (`'Rectangular'`, `'Circular'`, `'Tube / Pier'`, `'Stairs'`, `'Curb & Gutter'`)
- [ ] In `src/renderer/src/utils/constants.ts`, add `export const SHAPE_FIELD_LABELS: Record<ShapeType, Record<string, string>>` mapping each shape's input field keys to their display labels (e.g., `rectangular: { length: 'Length', width: 'Width', thickness: 'Thickness' }`)
- [ ] Import `ShapeType` from `../types/estimate` in `constants.ts`
- [ ] Create `src/renderer/src/components/estimate/DimensionField.tsx`: define `interface DimensionFieldProps { label: string; dimension: DimensionInput; onChange: (d: Partial<DimensionInput>) => void; allowedUnits?: MeasureUnit[] }` and render a compact group with a `CalcInput` for the numeric value and an Ant Design `Select` for the unit, defaulting `allowedUnits` to `['ft', 'in', 'm', 'cm']`
- [ ] In `DimensionField.tsx`, call `onChange({ value: v })` on `CalcInput` change and `onChange({ unit: u })` on `Select` change
- [ ] Create `src/renderer/src/components/estimate/ShapeInputRow.tsx`: accepts props for `areaId: string`, `sub: ConcreteSubSection`, the store's `updateConcreteSubSection` and `removeConcreteSubSection` actions
- [ ] In `ShapeInputRow.tsx`, render a label text input that calls `updateConcreteSubSection(areaId, sub.id, { label: v })`
- [ ] In `ShapeInputRow.tsx`, render an Ant Design `Select` for `sub.shapeType` populated from `SHAPE_LABELS`; on change, call `updateConcreteSubSection(areaId, sub.id, { shapeType: newType })`
- [ ] In `ShapeInputRow.tsx`, render one `DimensionField` per key in `sub.inputs` using `SHAPE_FIELD_LABELS[sub.shapeType]` for labels; for the `steps` field of `StairsInputs` (plain number, no unit), render a plain integer `InputNumber` instead of a `DimensionField`; on change, call `updateConcreteSubSection(areaId, sub.id, { inputs: { ...sub.inputs, [key]: { ...currentDim, ...partial } } })`
- [ ] In `ShapeInputRow.tsx`, render a quantity `InputNumber` (integer, min 1) that calls `updateConcreteSubSection(areaId, sub.id, { quantity: v })`
- [ ] In `ShapeInputRow.tsx`, render a read-only `CalcInput` displaying `sub.yards` (volume in yd³) and a delete button that calls `removeConcreteSubSection(areaId, sub.id)`
- [ ] In `src/renderer/src/components/estimate/ConcreteSection.tsx`, remove all static column headers (`Length / Width / Thickness / Total SqFt`) and the fixed `<CalcInput>` bindings for the top-level `length`, `width`, `thickness` fields
- [ ] In `ConcreteSection.tsx`, replace the sub-section map with `subSections.map(sub => <ShapeInputRow key={sub.id} areaId={areaId} sub={sub} ... />)`
- [ ] In `ConcreteSection.tsx`, add a `wastePercent` `CalcInput` in the totals row bound to `concrete.wastePercent`, calling `setConcrete(areaId, { wastePercent: v })` on change, with `min=0`, `max=50`, `step=1`, `precision=0`, and a `%` suffix
- [ ] Build and syntax check — run `npm run build` and verify no errors
- [ ] Commit — commit all changes for this feature

---

### Feature 6: i18n Updates

Add all translation keys required by the new shape types, field labels, and UI controls to both locale files.

- [ ] In `src/renderer/src/i18n/en.json`, under the `"concrete"` key, add `"shapeType": "Shape"`, `"quantity": "Qty"`, `"wastePercent": "Waste %"`, `"volumeYd3": "Volume (yd³)"`
- [ ] In `src/renderer/src/i18n/en.json`, add a `"concrete.shapes"` object with keys `"rectangular"`, `"circular"`, `"tube"`, `"stairs"`, `"curb"` mapped to their English display labels
- [ ] In `src/renderer/src/i18n/en.json`, add a `"concrete.fields"` object with keys `"length"`, `"width"`, `"thickness"`, `"diameter"`, `"height"`, `"outerDiameter"`, `"innerDiameter"`, `"steps"`, `"run"`, `"rise"`, `"curbHeight"`, `"curbWidth"`, `"gutterWidth"`, `"gutterDepth"` mapped to their English labels
- [ ] In `src/renderer/src/i18n/es.json`, replicate the same structure with Spanish translations for all keys added in the previous three tasks
- [ ] Verify that the i18n key paths used in `DimensionField.tsx` and `ShapeInputRow.tsx` match exactly the keys added here (no typos, no missing keys)
- [ ] Build and syntax check — run `npm run build` and verify no errors
- [ ] Commit — commit all changes for this feature

---

### Feature 7: General Refactor

Full project-wide cleanup of all modified files: remove dead code, consolidate duplicated patterns, ensure single source of truth, and update the README.

- [ ] In `src/renderer/src/components/estimate/ConcreteSection.tsx`, remove unused imports of `lengthFromInput`, `thicknessFromInput` from `utils/units` — these are now handled inside `DimensionField.tsx`
- [ ] In `ConcreteSection.tsx`, remove the `onSubField` helper function if it still exists — replaced by `DimensionField` callbacks
- [ ] In `ConcreteSection.tsx`, remove any destructured values from `useUnits()` that are no longer referenced in the JSX after the refactor
- [ ] In `src/renderer/src/utils/units.ts`, check if `areaFromInput` is referenced anywhere in the codebase using a project-wide search; if unused, delete it
- [ ] In `src/renderer/src/utils/units.ts`, ensure `MeasureUnit` is the single source of truth — if it is defined in `types/estimate.ts` and re-exported from `units.ts`, keep one canonical definition and have the other file re-export it; remove the duplicate declaration
- [ ] In `src/renderer/src/utils/calculations.ts`, verify that `calcDemolition` is called consistently — if the store or any component inlines the same math (`sqFt * pricePerSqFt`), replace with a call to `calcDemolition`; if `calcDemolition` is the duplicate, remove the inline and use it
- [ ] In `src/renderer/src/utils/calculations.ts`, confirm `round2` is declared exactly once at the top of the file; search for any duplicate `round2` declarations or redefinitions in other files and remove them
- [ ] In `src/renderer/src/store/estimateStore.ts`, remove any imports no longer used after the Feature 4 refactor (e.g., `calcTotalYards` if the store no longer calls it directly)
- [ ] In `src/renderer/src/store/estimateStore.ts`, remove any remaining `console.log` or `console.error` calls not wrapped in a dev-only guard
- [ ] Search all modified files for unused variables and remove them; pay attention to destructured store state that was consumed only by the old static inputs
- [ ] In `src/renderer/src/utils/constants.ts`, remove any imports that became unused after adding `SHAPE_LABELS` and `SHAPE_FIELD_LABELS`
- [ ] In `src/renderer/src/components/estimate/DimensionField.tsx` and `ShapeInputRow.tsx`, remove any imports or variables that are declared but not referenced
- [ ] Update `README.md`: add a section documenting the multi-geometry concrete calculation system, describing: (a) the five supported shape types and their input fields; (b) the `DimensionInput` model with per-field unit selection; (c) the `wastePercent` field and how it affects `totalYards`; (d) the migration path for legacy estimates without `shapeType`
- [ ] Build and syntax check — run `npm run build` and verify no errors
- [ ] Commit — commit all changes for this feature
