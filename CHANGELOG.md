# Maple Protein | Changelog 🍁

User-facing changes and deployment milestones, newest first. Published versions follow GitHub release records; Unreleased contains changes merged after the latest published release.

## Unreleased | Project Kaizen (改善)
- Added 264 automated protein calculation tests to reusable CI validation, including 250 data-driven checks and 14 known-answer/boundary checks (PR #38, #7); verified detection of a deliberately incorrect formula.
- Added independently collapsible panels with persistent layout preferences, touch-friendly headers and reduced-motion support; moved nutrition guidance below preset controls (#21, PR #36).
- Corrected boiled egg categorization and added an Eggs icon (#26, PR #34).
- Added configurable custom-food reference serving sizes, clearer labels and proportional protein calculations (#23, PR #24).
- Automated staging promotion with reusable validation, resolved source commits and staging-specific configuration (#22, PR #25).
- Fixed staging cache version to use the application source SHA and added an exact-match deployment gate (PR #33).
- Enabled CI on feature and fix branch pushes; feature and fix branches verified; negative validation and recovery tests verified (#32).

## v0.3.0-beta.1 | 2026-12-12
- Added a searchable, categorized library of 50 foods with offline caching.
- External JSON contains provisional protein, calorie, carbohydrate and fat estimates per 100 g; values await authoritative verification.
- Added automated food database validation and improved custom food access.
- PR #19; FEATURE-001 (#4).

## v0.2.2 | 2026-12-11
- Prevented duplicate meal preset names and added overwrite confirmation (#3, PR #14).
- Automated production service worker cache versioning (PR #15).
- Upgraded Actions dependencies (PR #16, merged during the Dec 11 local session).

## v0.2.1 | 2026-12-08
- Added meal preset deletion (#2, PR #9).
- Updated README with application link and overview.

## v0.2.0 | Momiji Edition | 2026-12-06 (local)
- Introduced Japanese-inspired icons, palette and typography.
- Aligned PWA manifest colors, refreshed cached assets and fixed Safari date input overflow.
- Isolated production cache naming (PR #1).
- Added MIT license during the same local session.

## v0.1.1 | 2026-12-05
- Initial Maple Protein release (commit bd9fe30).

See [Development journal](docs/dev_log.md), [DevOps study notes](docs/DEVOPS_CONCEPTS.md) and [Architecture](docs/ARCHITECTURE.md).
