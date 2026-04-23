# ConcreTool

Professional concrete estimation desktop app built with Electron, React, and TypeScript.

![Electron](https://img.shields.io/badge/Electron-30-47848F?logo=electron&logoColor=white)
![React](https://img.shields.io/badge/React-18-61DAFB?logo=react&logoColor=white)
![TypeScript](https://img.shields.io/badge/TypeScript-5-3178C6?logo=typescript&logoColor=white)
![License](https://img.shields.io/badge/License-MIT-green)

## Features

- **Multi-area estimates** — Create estimates with multiple service areas (patio, sidewalk, driveway, etc.)
- **Full calculation engine** — Concrete volume, labor, demolition, materials, rebar, gravel, and helpers
- **PDF export** — Professional PDF estimates and printable contracts
- **Bilingual** — Full English and Spanish support (i18n)
- **Dual currency** — USD and MXN with configurable exchange rate
- **Unit systems** — Imperial (ft, yd) and Metric (m, m³)
- **Templates** — Quick-start templates for common project types
- **Dark/Light theme** — Seamless theme switching
- **SQLite database** — Local data storage with automatic migrations
- **Secure** — Context isolation, CSP headers, no node integration in renderer

## Screenshots

<!-- Add screenshots here -->

## Getting Started

### Prerequisites

- [Node.js](https://nodejs.org/) >= 18
- npm >= 9

### Installation

```bash
# Clone the repository
git clone https://github.com/PadillaDevx/ConcreTool-app.git
cd ConcreTool-app

# Install dependencies
npm install

# Start in development mode
npm run dev
```

### Development

```bash
# Start dev server with hot reload
npm run dev

# Lint the codebase
npm run lint

# Build for production (without packaging)
npm run build:only

# Build and package for current platform
npm run build
```

### Building for Distribution

```bash
# Windows
npm run dist:win

# macOS
npm run dist:mac
```

> **Note:** Code signing requires environment variables. See [.env.example](.env.example) for details.

## Project Structure

```
src/
├── main/           # Electron main process
│   ├── index.ts    # App entry, window creation
│   ├── database.ts # SQLite setup & migrations
│   ├── security.ts # CSP policies
│   └── ipc/        # IPC handlers (database, pdf, settings, system)
├── preload/        # Context bridge (secure API exposure)
└── renderer/       # React frontend
    └── src/
        ├── components/  # UI and estimate section components
        ├── hooks/       # Custom React hooks
        ├── i18n/        # Internationalization (en/es)
        ├── pages/       # Route pages
        ├── store/       # Zustand state management
        ├── types/       # TypeScript type definitions
        └── utils/       # Calculations, currency, units, PDF templates
```

## Tech Stack

| Layer | Technology |
|-------|-----------|
| Desktop | Electron 30 |
| Frontend | React 18 + TypeScript 5 |
| UI Library | Ant Design 5 |
| State | Zustand + Immer |
| Styling | Tailwind CSS 3 |
| Database | better-sqlite3 |
| PDF | @react-pdf/renderer |
| i18n | i18next + react-i18next |
| Build | electron-vite + electron-builder |

## Concrete Geometry Types

ConcreTool supports five concrete shape types. Each estimate area can contain multiple sub-sections, each with its own shape, dimensions, and quantity multiplier.

| Shape | Input Fields |
|-------|-------------|
| **Rectangular** | Length, Width, Thickness |
| **Circular** | Diameter, Height / Depth |
| **Tube / Pier** | Outer Diameter, Inner Diameter, Height |
| **Stairs** | Steps (count), Run, Rise, Width |
| **Curb & Gutter** | Length, Curb Height, Curb Width, Gutter Width, Gutter Depth |

All volumes are computed in cubic feet (ft³), then converted to cubic yards (yd³) for ordering purposes.

## DimensionInput Model

Every dimension field uses a `DimensionInput` object that stores a numeric value paired with an independent unit:

```ts
interface DimensionInput {
  value: number
  unit: 'ft' | 'in' | 'm' | 'cm'
}
```

This allows the user to mix units freely within the same section — for example, entering a slab length in feet while specifying its thickness in inches. All values are converted to feet internally before volume calculation via `convertToFeet(value, unit)`.

## Waste Factor

Each concrete section has a `wastePercent` field (default `0`, range `0–50`). After summing all sub-section volumes, the waste factor is applied:

```
totalYards = (totalVolumeFt3 / 27) * (1 + wastePercent / 100)
```

The user can also override `totalYards` with a manual value by toggling the **Manual Yards** switch, useful when the concrete supplier rounds up to full loads.

## Legacy Migration

Estimates saved before the multi-shape geometry system was introduced store a flat `length / width / thickness` on the concrete section. When such an estimate is loaded, `recalcArea()` automatically migrates it in-place:

1. A single `rectangular` sub-section is created from the legacy `length`, `width`, and `thickness` values.
2. The `shapeType`, `inputs`, and `quantity` fields are populated.
3. Volume and yard calculations proceed normally.

No data is lost and no manual action is required from the user.

## Configuration

Settings are managed through the in-app Settings page:

- **Language** — English / Español
- **Theme** — Light / Dark
- **Units** — Imperial / Metric
- **Currency** — USD / MXN
- **Exchange Rate** — Configurable MXN per USD
- **Company Info** — Name, phone, address, logo
- **Price List** — Default labor rates by project type

## License

This project is licensed under the MIT License — see the [LICENSE](LICENSE) file for details.
