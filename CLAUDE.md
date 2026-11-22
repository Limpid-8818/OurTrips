# Repository Guidelines

## Project Structure & Module Organization

- `src/client/`: React 19 + TypeScript Web client (`components/`, `lib/`, `styles/`).
- `src/worker/`: Cloudflare Workers + Hono backend (`db/`, `middleware/`, `routes/`, `services/`).
- `src/shared/`: Isomorphic TypeScript modules shared by Web and Worker (`types.ts`, `geo.ts`, `avatar.ts`).
- `src/vendor/`: Vendored interactive map and snap-drawer engines (`trip-map/`, `drawer/`).
- `migrations/`: Cloudflare D1 SQLite schema migrations (`0001_init.sql`).
- `ios/`: Native SwiftUI + iOS 26 Liquid Glass client (`OurTrips/`, `OurTripsUITests/`, `scripts/`).
- `test/`: Vitest unit and integration test suites (`api.test.ts`, `avatar.test.ts`, `client-api.test.ts`, `spending.test.ts`, `helpers.ts`).
- `scripts/`: Quality gate and data generation scripts (`check-dependencies.mjs`, `check-lockfile.mjs`, `check-token-consistency.mjs`, `check-ios-quality.mjs`, `check-horizontal-rules.sh`).
- `docs/`: API and multi-platform integration references (`api.md`, `mobile-integration.md`).

## Setup, Build, and Development Commands

- `pnpm install`: Install dependencies with `pnpm`.
- `pnpm dev`: Start local Vite + Cloudflare Workers development server with D1 and R2 bindings.
- `pnpm build`: Run TypeScript typechecking and build the production client + worker bundle into `dist/`.
- `pnpm test`: Run the Vitest unit and integration test suite.
- `pnpm test:ios`: Run deterministic offline iOS XCUITests on iPhone simulator (`ios/scripts/test-ios.sh`).
- `pnpm lint`: Run Biome, Markdownlint, and horizontal-rule checks.
- `pnpm format`: Auto-fix code formatting with Biome, Markdownlint, and `xcrun swift-format`.
- `pnpm typecheck`: Run TypeScript compiler checks across `tsconfig.app.json` and `tsconfig.worker.json`.
- `pnpm check:tokens`: Verify CSS custom properties in `src/client/styles/tokens.css` match `DESIGN.md`.
- `pnpm check:ios`: Verify iOS Swift formatting (`ios/.swift-format`), `OTTheme` token parity with Web, `cities.json` sync, `Localizable.xcstrings`, `Info.plist`, and `project.pbxproj`.
- `pnpm check:deps`: Run lockfile consistency check, `knip` dead-code analysis, `pnpm audit`, and `pnpm outdated`.
- `pnpm check:ci`: Full CI quality gate (`lint` + `typecheck` + `check:tokens` + `check:ios` + `test` + `check:deps:ci` + `build`).

## Local Development Notes

- **Database auto-bootstrap**: The Worker automatically initializes D1 tables on the first request (`src/worker/services/bootstrap.ts`), so `pnpm dev` works out of the box without manual migration steps.
- **iOS simulator testing**: Run `bash ios/scripts/test-ios.sh` to execute deterministic offline XCUITest cases in low-resource serial mode on iPhone simulator.

## Coding Style & Naming Conventions

- **Formatting**: Enforced via Biome (`biome.json`, 2-space indentation, organized imports) and Markdownlint (`.markdownlint.json`).
- **Components & Modules**: React components and Swift types use `PascalCase` (`CalendarView.tsx`, `MapTabView.swift`); shared utilities and worker services use `kebab-case` (`year-map.ts`, `routes.ts`).
- **Styling**: Centralize color tokens in `src/client/styles/tokens.css` (Web) and `ios/OurTrips/Core/Theme/Theme.swift` (`OTTheme` on iOS). Never duplicate `:root` color palettes across component stylesheets.
- **Markdown**: Never use horizontal rules (`---`) outside YAML frontmatter; always specify language tags on fenced code blocks.

## Testing Guidelines

- Backend and shared logic changes must be covered by Vitest tests in `test/`.
- Tests use the in-memory `node:sqlite` D1 adapter and R2 mock in `test/helpers.ts` for fast, deterministic execution.
- iOS UI or state flow changes should be verified with `OurTripsUITests` via `bash ios/scripts/test-ios.sh`.

## Development Workflow

1. **Branch**: Create a feature or fix branch from `main` (e.g., `feat/trip-playback`, `fix/calendar-timezone`).
2. **Develop & Verify**: Implement changes, add or update tests, and run `pnpm check:ci` locally.
3. **Commit**: Follow [Conventional Commits](https://www.conventionalcommits.org/):
   - Format: `<type>[optional scope]: <description>` (`feat`, `fix`, `docs`, `style`, `refactor`, `perf`, `test`, `build`, `ci`, `chore`, `revert`).
   - Imperative mood, lowercase description, no trailing period, under 72 characters.
   - Commit messages must be clean: never include `Co-Authored-By` lines, AI attribution markers, or procedural narration.

## Design Reference

Before modifying UI components or styles, consult `DESIGN.md`. It defines the warm editorial visual direction, light/dark color tokens, typography scale, component patterns, and iOS 26 Liquid Glass parity rules. When changing color tokens in `src/client/styles/tokens.css`, update `DESIGN.md` in the same commit so `pnpm check:tokens` passes.

## Pre-commit Hooks

Husky runs `.husky/pre-commit` automatically before each commit:

1. `pnpm lint:staged` (Biome format/lint on staged code + Markdownlint and horizontal-rule check on staged `.md` files)
2. `pnpm typecheck`
3. `pnpm check:deps:commit` (lockfile drift check + `knip`)
4. `node ./scripts/check-token-consistency.mjs` (when `src/client/styles/tokens.css` is staged)
5. `node ./scripts/check-ios-quality.mjs` (when iOS files, Web color tokens, shared geo utilities, or bundled cities change)

## Configuration & Security Notes

- Keep secrets (`MAPBOX_TOKEN`, production credentials) in `.dev.vars` or Cloudflare Secrets, never committed to Git.
- iOS build-time backend origin overrides go in `ios/Config/Backend.local.xcconfig` (gitignored); see `ios/Config/Backend.local.xcconfig.example`.
- All space media (`GET /api/spaces/:slug/media/:mediaId`) and QQ avatar proxy endpoints (`GET /api/avatar/qq/:qq`) require authentication and space membership checks.
