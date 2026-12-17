# Maple Protein | Development journal 🏯

A daily record of practical development and DevOps learning. Dates use the project’s local Eastern time (UTC-05:00 in December). Reconstructed from main-branch commit history, GitHub releases and recorded session results through December 17, 2026. Manual test totals are maintainer-reported; automated results are identified separately. Days without verified changes are not invented.

## December 17 | Kaizen: Automated regression testing

**Accomplishments**
- Verified rejection and recovery for invalid service-worker JavaScript and negative nutritional data.
- Added dependency-free Node.js regression tests for the actual application calculation function.
- Generated five portion checks for each of 50 foods, plus 14 explicit calculation and boundary checks.
- Integrated the suite into reusable validation for branch CI, PRs, staging and production.
- Deliberately doubled the protein formula to prove the suite detects valid JavaScript with incorrect behavior, then restored it.
- Verified the final branch diff contained only the test file and validation workflow; no application or food data changes.

| Test or gate | Result |
| --- | --- |
| Invalid JavaScript, CI #66 | Expected failure |
| JavaScript recovery | Passed |
| Invalid food data, CI #68 | Expected failure |
| Food recovery, CI #69 | Passed |
| Automated regression suite | 264/264 passed; 113.38 ms |
| Manual formula mutation | Expected assertion failure |
| Final recovery, CI #74 | Passed |
| PR CI #75 | Passed |
| Production and staging integration | Maintainer confirmed successful checks and working apps |
| Staging promotion #10 | Passed; source and cache SHA matched |

**Challenge and resolution:** Syntax checks cannot detect an incorrect but syntactically valid formula. Assertions against known answers and data-driven expected values add behavioral protection. Invalid input returns zero under the current calculation contract.

**Learning:** Unit tests, parameterized testing, assertions, boundary testing, floating-point tolerance, DRY, semantic validation, fail-fast behavior, actionable errors and manual mutation testing.

**Traceability:** PR #38, main commit b6b0386, final feature commit 6a07d1b. INFRA-005 (#32) completed; QA-001 (#7) partially completed.

**Remaining limitations:** Function extraction depends on the inline declaration structure. Tests do not verify browser interactions, persistence or scientific nutrition accuracy. Future work should consider extracting a shared module and adding browser automation.

**Next objective:** Browser-based functional regression testing (#7).

## December 16 | Kaizen: Collapsible interface

**Accomplishments**
- Made five application cards collapsible and extended persistence to the existing nested Food Library (six panels total).
- Kept daily protein progress visible and preserved unfinished meals, presets and nutritional records.
- Added path-scoped interface preferences, touch-friendly headers, focus indicators and reduced-motion support.
- Refined nutritional guidance placement beneath the preset deletion button after visual QA.
- Removed a redundant egg icon declaration.
- Verified automatic feature-branch CI and completed the full staging-to-production feature delivery.

**Challenge and resolution:** Inline nutritional guidance wrapped alongside the delete button. A block-level paragraph with dedicated spacing corrected the layout without changing calculations or preset logic.

| Manual test suite | Result |
| --- | --- |
| Initial UI acceptance | 7/7 |
| Initial regression testing | 7/7 |
| Final staging smoke tests | 6/6 |
| Production acceptance | 7/7 |
| Total | 27/27 |

**Pipeline evidence:** CI run #59 passed in 8 seconds with production deployment skipped. Staging runs #8 and #9 passed in 31 and 51 seconds respectively, with matching source and cache SHAs. PR #36 merged; maintainer confirmed production functionality and improved mobile appearance.

**Learning:** Native HTML details/summary, state management, separation of concerns, graceful degradation, accessibility, inline versus block layout, visual QA, risk-based regression testing and shift-left testing.

**Traceability:** FEATURE-005 (#21), PR #36, commits 08c0ef4 and a219f45. Feature and fix push CI verified; #32 remains open for negative validation tests.

**Next objective:** Automated functional regression testing (#7), including remaining negative CI checks (#32).

## December 15 | Kaizen: Operation Egg and pipeline recovery

**Accomplishments**
- Corrected food categorization: boiled eggs now have a dedicated Eggs category and icon.
- Discovered and resolved the staging cache-version defect.
- Implemented an automated deployment quality gate.
- Enabled automatic CI for feature and fix branches.
- Diagnosed and recovered from a production deployment failure.
- Successfully completed staging and production acceptance testing.

**Challenge and resolution:** Staging run #6 transferred the correct application but used the workflow commit for the cache version. GitHub reserves GITHUB_SHA; switching to SOURCE_SHA and checking the exact generated cache declaration resolved the mismatch. Run #7 verified source and cache SHA ef63f0c2c725fd7b19368d519ada4e72f3c5ce77. Production run #51 initially failed to retrieve the Pages artifact; retry succeeded without code changes. Exact incident root cause remains unconfirmed.

| Manual test suite | Result |
| --- | --- |
| Initial staging QA | 10/10 |
| Infrastructure production smoke test | 5/5 |
| Final staging QA | 6/6 |
| Final production acceptance | 6/6 |
| Total | 27/27 |

**Learning:** Root cause analysis, reserved variables, quality gates, shift-left testing, branch synchronization, transient failure recovery.

**Traceability:** PRs #33 and #34; issues #17, #22 and #26 closed. #32 remains open for feature-branch and negative validation tests. Next: collapsible sections (#21).

## December 14 | Kaizen: Automated staging promotion

**Accomplishments**
- Extracted reusable application validation and separated production deployment from validation.
- Created manual staging promotion from a selected branch, resolving an exact source commit before validation.
- Automated staging storage key and cache prefix configuration.
- Restricted staging deployment to trusted main workflow and protected environment credentials.
- Transferred only allowlisted application files to the staging repository.

**Challenge and resolution:** Manual copying and environment configuration created drift risk. Automated configuration and a scoped deployment credential reduced manual work.

**Testing:** Initial staging workflow completed in 30 seconds; maintainer confirmed 10/10 integration tests including offline operation and separate storage/cache names. Source and main were identical, so distinct-commit cache correctness was not yet proven (resolved Dec 15).

**Learning:** Least privilege, environment promotion, reusable workflows, immutable source selection, integration testing. Same-origin storage naming is not a security boundary.

**Traceability:** PR #25, issue #22.

## December 13 | Kaizen: Custom serving sizes

**Accomplishments**
- Added configurable reference serving sizes for custom foods.
- Centralized proportional protein calculation and input validation.
- Preserved 100 g reference for database foods and existing saved records.
- Clarified serving size, protein rate and consumed amount labels.

**Challenge and resolution:** A label reporting protein per serving was previously treated as protein per 100 g. The corrected formula is consumed weight / reference serving weight × protein per reference serving.

**Testing:** Maintainer reported 17/17 staging tests; production workflow passed. Historical inaccurate entries were not recalculated.

**Learning:** Regression testing, boundary validation, backward compatibility and small bug-fix branches.

**Traceability:** PR #24, issue #23.

## December 12 | Kaizen: Food library

**Accomplishments**
- Introduced external JSON database with 50 foods in 10 categories.
- Added searchable/collapsible food library, dynamic category generation and offline caching.
- Validated unique IDs/names and numerical nutrition values in CI.
- Improved custom food access, search state and ingredient validation.
- Published v0.3.0-beta.1.

**Challenge and resolution:** Hardcoded food data limited maintainability. Separating data from UI logic made expansion easier. Nutrition values are provisional estimates, not verified USDA data.

**Learning:** Data-driven design, schema validation, asynchronous loading, offline caching and release management.

**Traceability:** PR #19, issue #4.

## December 11 | Preset improvements and cache automation

**Accomplishments**
- Prevented duplicate preset names using normalized comparisons and overwrite confirmation.
- Automated production cache version generation using commit SHA.
- Upgraded GitHub Actions dependencies.
- Published v0.2.2.

**Challenge and resolution:** Duplicate presets caused confusion; normalization and explicit confirmation resolved ambiguity. Automatic cache generation reduced manual version bumps.

**Learning:** Idempotent-style update behavior, cache invalidation, dependency maintenance.

**Traceability:** PRs #14, #15, #16; issue #3.

## December 10 | Continuous deployment

**Accomplishments**
- Implemented GitHub Actions production deployment pipeline.
- Connected successful validation to GitHub Pages deployment.

**Learning:** CI versus CD, deployment artifacts, conditional jobs and automated publishing.

**Traceability:** PR #12.

## December 9 | Continuous integration

**Accomplishments**
- Added automated JavaScript validation.
- Deliberately introduced a syntax error to verify CI detects failures, then restored valid code.

**Learning:** Negative testing, automated feedback and quality gates.

**Traceability:** PR #11, issue #6 (CI/CD milestone).

## December 8 | Momiji patch 01

**Accomplishments**
- Added meal preset deletion with confirmation and persistent storage updates.
- Updated README with live application link and project overview.
- Published v0.2.1.

**Learning:** Bug lifecycle, persistence, regression testing and documentation.

**Traceability:** PR #9, issue #2.

## December 6 | Momiji Edition (紅葉)

**Accomplishments**
- Introduced Japanese-inspired icons, theme colors and typography.
- Updated PWA manifest and cache version; fixed Safari date input overflow.
- Isolated production service worker cache naming.
- Published v0.2.0 and added MIT license.

**Testing:** Maintainer confirmed 8/8 staging checks and production testing; iOS home-screen icon required reinstall, with backup restored and new entries persisted.

**Learning:** Feature branches, PWA manifests, service workers, browser caching, release testing and backup/restore.

**Traceability:** PR #1.

## December 5 | Project foundation

**Accomplishments**
- Created initial Maple Protein PWA and repository release v0.1.1.
- Established the application as a practical DevOps learning project.

**Learning:** Git repositories, static hosting and incremental development.

**Traceability:** Initial commit bd9fe30.

---

## Next session template

### YYYY-MM-DD | Session title
**Accomplishments:** What shipped or changed.
**Challenge and resolution:** What failed, why, and how it was corrected.
**Testing:** Actual results and remaining checks.
**Learning:** Concepts practiced and their practical meaning.
**Traceability:** Issues, PRs, commits or workflow runs.
**Next objective:** One clear next step.
