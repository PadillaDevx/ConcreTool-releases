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
