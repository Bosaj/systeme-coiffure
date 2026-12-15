# Changelog

All notable changes to this project are documented here. Format: [Keep a Changelog](https://keepachangelog.com/), versioning: [SemVer](https://semver.org/).

## [Unreleased]

## [0.5.0] - 2026-12-15
### Added
- Arabic (right to left) on the site and in the engine's `LOCALIZATION`, beside French, Darija and English. On a first visit the site follows the browser's language.
- Style names, fade heights and necklines are now shown in the chosen language on the page and on the Barber Card (the engine and share links keep their own values).
- Page texts moved to `web/i18n.js`; a test fails if a language is missing a text.

## [0.4.0] - 2026-12-14
### Added
- Working web page (live at https://systeme-coiffure.vercel.app) in French, Darija and English: face-shape picker or measurement helper, haircut suggestions, Barber Card editor with live preview, copy / share / print, and a read-only card view for links.
- `toBase64Url` / `fromBase64Url` so the engine runs in browsers; `DEFAULT_SHARE_BASE` and an optional `shareBase` argument.
- `scripts/build-site.mjs` (static site in `dist/`), `vercel.json` with a strict Content-Security-Policy, and `tests/web.test.mjs`.

### Changed
- Share links now open the live site (`…/#card=<token>`) instead of an unregistered domain. Bare tokens still decode.
- The old placeholder page (its button did nothing) is replaced.

## [0.1.0] - 2026-10-18
### Added
- Initial repository scaffold: README (with architecture, roadmap and an LLM-handoff section), LICENSE, .gitignore, CONTRIBUTING, CODE_OF_CONDUCT, SECURITY, issue/PR templates, and wiki pages.
