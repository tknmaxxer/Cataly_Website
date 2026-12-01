# Cataly design
Own the visual system and the homepage implementation for the Astro site at the repository root, which imports this workspace package. Use Bun and the root lockfile. Never commit or publish without explicit owner instruction.

## Commands
- Install from the repository root: `bun install --frozen-lockfile`.
- Generate (needs `uv`): `bun run tokens`. Check: `bun run tokens:check`, `bun run test`, `bun run typecheck`, `bun run design:lint`.
- Review: `bun run storybook`. Verify: `bun run test-storybook` and `bun run build-storybook`.
- Full page: `bun run build` at the repository root (writes `dist/`).

## Layout
DESIGN.md owns every value; generated/ is compiler output. src/fieldGuide/ is the homepage: board.js (scroll-driven camera over one paper board), fieldGuide.js (page assembly), sheet.js/sheet.css (chapter sheets), content.js (copy and structure), opening.ts/opening.css (opening sheet), instruments/ (one module per hands-on instrument; base.css holds the shared control primitives). src/components/ wraps it for React (Homepage, Sheet). src/assets/ holds licensed fonts and approved Cataly art. stories/ renders the same implementation the website imports.

## Rules
- Pages and instruments never define colours, font sizes or families: add a value to DESIGN.md, run `bun run tokens`, use the generated custom property. `test/tokens.test.ts` rejects literals under src/.
- Scene colours come from the `--scene-*` variables set per chapter theme in sheet.css.
- Every instrument mount works when its chapter is rendered alone, is idempotent and returns a cleanup.
- Scroll stays native; only the board camera reads it. Do not intercept wheel or touch.
- Do not import historical scratch prototypes or KPR assets.
