# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Project Overview

This is **OHIF v3** (Open Health Imaging Foundation) — a zero-footprint, extensible medical imaging viewer. It's a monorepo managed by **Lerna + Yarn Workspaces**, with Webpack 5 Module Federation for dynamic extension loading.

## Development Commands

### Setup
```bash
yarn install --frozen-lockfile   # Restore dependencies (always use --frozen-lockfile)
yarn config set workspaces-experimental true
```

### Running the App
```bash
yarn dev                          # Default dev experience (webpack dev server)
yarn dev:fast                     # Experimental fast dev mode using rsbuild
yarn dev:orthanc                  # Dev with Orthanc PACS backend proxy
yarn dev:orthanc:no:cache         # Orthanc dev without webpack cache
yarn dev:dcm4chee                 # Dev with dcm4chee backend
yarn dev:static                   # Dev with static file serving
```

Config is selected via the `APP_CONFIG` env var, which loads a file from `platform/app/public/config/` (e.g., `config/default.js`, `config/e2e.js`, `config/google.js`).

### Building
```bash
yarn build                        # Production build for PWA Viewer
yarn build:dev                    # Development build
yarn build:ci                     # CI build (Netlify config)
yarn build:demo                   # Demo build with Rollbar
cd platform/app && yarn build     # Build just the viewer app
```

### Testing

#### Unit Tests (Jest)
```bash
yarn test:unit                    # Run all unit tests with coverage
yarn test:unit:ci                 # CI mode: --runInBand, collect coverage
yarn test-watch                   # Watch mode with coverage

# Run a single test or package's tests
cd platform/core && yarn test:unit          # Run core package tests
jest --testNamePattern="my test name"       # Run tests matching a pattern
jest path/to/test.test.ts                   # Run a specific test file
```

Unit tests live in `src/**/__tests__/` directories within each package. Test config: root `jest.config.js` references per-package `jest.config.js` files via the `projects` field. Config base is at `jest.config.base.js` (jsdom environment, babel-jest transform).

#### E2E Tests (Playwright)
```bash
yarn test:e2e                      # Run all Playwright tests headless
yarn test:e2e:ui                   # Run with Playwright UI mode
yarn test:e2e:headed               # Run headed (visible browser)
yarn test:e2e:debug                # Run with Playwright debugger
yarn test:e2e:serve                # Start the E2E test server
yarn test:e2e:dist                 # Run E2E against production build
yarn test:e2e:update               # Update screenshots for changed tests
```

E2E tests are in the root `tests/` directory. Config is `playwright.config.ts` — runs against `http://localhost:3335`, uses `data-cy` as the test ID attribute, Chromium only. The web server auto-starts with `APP_CONFIG=config/e2e.js`.

### Linting & Formatting
```bash
# Prettier is run via pre-commit hooks (husky + lint-staged)
# Format staged files manually:
npx prettier --write "src/**/*.{js,json,css}"
```

### Other Useful Commands
```bash
yarn cli                          # Run the OHIF CLI tool
yarn clean                        # Clean all package build outputs
yarn clean:deep                   # Clean including node_modules
yarn see-changed                  # List packages changed since last release (lerna)
yarn release                      # Run lerna version + publish
```

### Cornerstone3D Local Development
```bash
yarn cs3d:install                 # Install CS3D dependencies in libs/@cornerstonejs
yarn cs3d:build                   # Build CS3D ESM
yarn cs3d:watch                   # Watch-build CS3D ESM
yarn cs3d:link                    # Symlink local CS3D into OHIF node_modules
yarn cs3d:unlink                  # Remove symlinks
```

## Architecture

### Monorepo Structure
```
├── extensions/           # Modular functionality plugins (each self-contained)
├── modes/                # Workflow configurations (layout, panels, tools per use-case)
├── platform/
│   ├── app/              # Main viewer app (@ohif/viewer) — the shell that wires everything
│   ├── core/             # Business logic, services, data sources (@ohif/core)
│   ├── ui/               # Legacy React component library (@ohif/ui)
│   ├── ui-next/          # Modern UI components with TailwindCSS (@ohif/ui-next)
│   ├── i18n/             # Internationalization support
│   ├── cli/              # CLI tooling
│   └── docs/             # Documentation
├── tests/                # Playwright E2E tests
├── addOns/               # External add-on packages
└── libs/                 # Local library development (Cornerstone3D)
```

### App Bootstrap Flow (appInit.js)

`platform/app/src/appInit.js` is the central bootstrap:

1. Creates `CommandsManager`, `ServicesManager`, `HotkeysManager`
2. Registers all core services (Measurement, DisplaySet, Toolbar, ViewportGrid, HangingProtocol, etc.)
3. Loads extensions via `pluginImports.js` (auto-generated at build time from `pluginConfig.json`)
4. Registers extensions with the ExtensionManager
5. Loads modes, calling each mode's `modeFactory` if present
6. Returns `{ appConfig, commandsManager, extensionManager, servicesManager, hotkeysManager }`

### Configuration System

Runtime configuration is selected at build/dev time:
- `APP_CONFIG` env var points to a file in `platform/app/public/config/` (e.g., `config/default.js`)
- Config files define: data sources, extensions to load, modes to load, router basename, customization, hotkeys, etc.
- `loadDynamicConfig.js` handles runtime config merging
- `pluginConfig.json` in `platform/app/` declares which extensions and modes are available, along with their versions and whether they're loaded by default

### Extension System

Extensions are self-contained packages that export modules:
- `getViewportModule` — Custom viewport rendering
- `getToolbarModule` — Toolbar buttons and configuration
- `getPanelModule` — Side panel components
- `getCommandsModule` — Named commands for the CommandsManager
- `getSopClassHandlerModule` — DICOM SOP Class handling
- `getHangingProtocolModule` — Hanging protocol rules
- `getDataSourcesModule` — Data source implementations
- `getLayoutTemplateModule` — Layout templates
- `getContextModule` — Context-specific behavior

Each extension must export an `id` (from `id.js`) and an `index.tsx` entry point.

### Mode System

Modes define the complete UI layout and tool configuration for a specific clinical workflow (longitudinal reading, microscopy, segmentation, TMTV, etc.). A mode specifies:
- **layoutTemplate** — The viewport grid layout
- **hangingProtocols** — Which hanging protocols to apply
- **tools** — Which tools appear in the toolbar
- **panels** — Which side panels are available
- **extensions** — Which extensions to activate

Modes are defined in `modes/<name>/src/index.ts` and export `{ id, modeFactory }`.

### Service-Oriented Architecture (PUB-SUB)

All core services use a pub-sub pattern extending `pubSubServiceInterface.ts`. Services are registered in `appInit.js` and accessible via `servicesManager.services`. Key services:

| Service | Purpose |
|---------|---------|
| DisplaySetService | Organizes image series into display sets |
| MeasurementService | Handles annotations and measurements |
| HangingProtocolService | Controls image layout and display rules |
| ToolbarService | Manages toolbar buttons, tool states, viewport action corners |
| ViewportGridService | Manages viewport layout (splits, active viewport) |
| SegmentationService | AI/ML segmentation loading and rendering |
| CornerstoneViewportService | Cornerstone rendering engine and presentation states |
| ToolGroupService | Creates and manages tool groups |
| SyncGroupService | Synchronizes zoom, pan, scroll across viewports |
| CustomizationService | Customizes app behavior via configuration |
| PanelService | Manages side panels |
| UserAuthenticationService | Injects tokens into DICOMweb requests |
| CornerstoneCacheService | Manages the Cornerstone image cache |

### Commands Manager

Tracks named commands scoped to a context. Commands are looked up across active contexts in priority order. Call `commandsManager.runCommand(commandName, data)` to execute.

### Extension Manager

Aggregates extension modules, manages data sources, and provides a centralized registry. Created in `appInit.js` with references to commandsManager, servicesManager, and appConfig.

### Import Alias Convention

The rsbuild config defines these aliases (available in `platform/app/src`):
```
@            → platform/app/src
@components  → platform/app/src/components
@hooks       → platform/app/src/hooks
@routes      → platform/app/src/routes
@state       → platform/app/src/state
```

## Key Technologies

- **React 18 + TypeScript** — UI framework
- **Cornerstone.js** (v3) — Medical image rendering engine
- **Webpack 5** — Module Federation for dynamic extension loading
- **Rsbuild** — Experimental fast dev mode alternative to Webpack
- **Zustand** — State management
- **TailwindCSS** — Utility-first styling
- **DICOMweb** — Web-based DICOM image retrieval protocol
- **dcmjs** — DICOM parsing and serialization
- **ONNX Runtime** — AI model inference (SAM segmentation models)
- **Playwright** — End-to-end testing
- **Jest** — Unit testing
- **Lerna** — Monorepo orchestration

## Development Patterns

### Never modify core architecture
Implement solutions via extensions and modes. Only modify platform/core or platform/app as a last resort when there's an architectural constraint.

### Always prioritize pub-sub over useEffect
```ts
useEffect(() => {
  const subscriptions = [
    cornerstoneViewportService.subscribe(EVENTS.VIEWPORT_DATA_CHANGED, handleViewportDataChanged),
    syncGroupService.subscribe(EVENTS.VIEWPORT_REMOVED, onHotKeyRemoval),
    syncGroupService.subscribe(EVENTS.VIEWPORT_ADDED, onHotKeyAddition),
  ];
  return () => { subscriptions.forEach(({ unsubscribe }) => unsubscribe()); };
}, []);
```

### Adding New Tools
1. Create tool class in `extensions/cornerstone/src/tools/`
2. Register in the tool module's `toolNames.ts`
3. Add to toolbar via `getToolbarModule.tsx`
4. Add measurement mapping in `measurementServiceMappings/` if needed

### Creating Extensions
Must export: `id.js` (unique identifier) + `index.tsx` (registration). Module functions follow the pattern `get<ModuleName>Module`.

### Creating Stores, Hooks, Providers, Synchronizers
- **Stores** → `extensions/<name>/stores/` (Zustand, follow `useLutPresentationStore.ts`)
- **Hooks** → `extensions/<name>/hooks/` (follow `usePatientInfo.tsx`)
- **Providers** → `extensions/<name>/providers/` or `contexts/` (follow `ViewportGridProvider.tsx`)
- **Synchronizers** → `extensions/<name>/synchronizers/` (follow `frameViewSynchronizer.ts`)
- **Icons** → add to `icons/` dir, register with `import { addIcon } from '@ohif/extension-default/src/utils'`

### Overriding OHIF Components
Create a replacement component in your extension's `components/` directory, then use it in your mode's layout instead of the original ui-next component.

### Mode Layout
The `layoutTemplate` in a mode is a function returning a layout object. See `modes/longitudinal/src/index.ts` for the reference example.

## DICOM & Medical Imaging

- Multi-format support: CT, MRI, X-Ray, Mammography, Ultrasound, PET, Microscopy, Video, PDF, ECG
- SOP Class handlers for specialized DICOM types (RT Struct, SEG, SR, PMAP, Dynamic Volume)
- DICOMweb protocol for web-based image retrieval
- Hanging Protocols define image arrangement and display (JSON config in `hps/` directories)
- Measurement tools: bidirectional, polyline, annotations, Cobb angle, etc.
- Export: DICOM SR, CSV reports
