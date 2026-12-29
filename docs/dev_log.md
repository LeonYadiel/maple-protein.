# Maple Protein | Development journal 🏯

A record of practical development and DevOps learning through December 29, 2026. Dates use Eastern time. Entries draw on commit history, releases, workflow runs and maintainer-reported manual checks.

## December 29 | Kaizen — Modular tracker released to production

**Staging verification**

The maintainer reopened the upgraded staging app before importing anything. The December 28 total, individual entries, goal, presets and panel preferences matched the pre-upgrade baseline. With the device offline, a temporary 10 g entry survived a refresh. Deleting it and refreshing returned the total to the baseline.

The maintainer tested both backup choices on staging. Cancelling left the records unchanged. Confirming restored the December 28 snapshot, which still matched after a refresh. A separate production export passed staging validation up to the confirmation prompt. The maintainer cancelled that import and kept a separate mobile backup.

**Release and production verification**

[PR #52](https://github.com/LeonYadiel/maple-protein./pull/52) merged the modular tracker into `main` at [e9c7427](https://github.com/LeonYadiel/maple-protein./commit/e9c7427228e67fbe82cc876b8579bb78be414c53). The branch update after staging changed only this journal. The maintainer reported that CI and production deployment passed. The previous production revision was [fde16f8](https://github.com/LeonYadiel/maple-protein./commit/fde16f86da4c403707f396f79029b09135a95825).

On the primary mobile device, the maintainer confirmed that the app opened with its existing records and familiar layout. After closing the app and reopening it in airplane mode, the food library and calculators worked and the records remained intact. No production restore was needed.

**Learning**

Opening the upgraded app before restoring anything showed that the migration preserved existing records. Testing restore separately on staging verified recovery without replacing production data.

**Next objective**

Compare the released modules with the [Kintsugi Design Lab](https://github.com/LeonYadiel/maple-protein-design-lab). Map the new screens and interactive nutrient displays to the existing modules, and decide how to represent missing nutrient values in older protein-only records before changing the UI.

## December 28 | Kaizen — Safer saves and a smaller application entry point

**Accomplishments**

- Changed logging, deletion and goal updates to prepare a proposed change before saving. Storage returns the serialized snapshot after a successful write, so the application can reuse it.
- Moved shared DOM helpers, settings, dashboard rendering and food-library controls into four modules. This reduced `js/app.js` from 735 to 318 lines and brought the offline inventory to 20 entries.
- Configured CI to cancel superseded development runs while keeping production and manual runs independent. Added HTML checks for duplicate inline scripts, a missing or repeated application entry point and invalid document structure.

**Automated testing**

The regression suite reached 66 passing tests. Four new tests simulated startup with saved records, custom meal logging without the food database, quick logging and meal entry after repeated renders. The grouped food test retained all 250 portion checks.

Local negative tests caught an extra click handler and a broken custom-food fallback. The HTML validator rejected eight malformed examples, including the duplicated service worker block encountered during extraction.

**Staging preparation**

The maintainer recorded the existing goal and totals and exported a backup before upgrading staging. The staged build used [9c989e3](https://github.com/LeonYadiel/maple-protein./commit/9c989e3d91474ce5a842c67519f2e19773c4d3f9). Verification continued on December 29.

## December 27 | Kaizen — Storage migration verified on staging

**Accomplishments**

Added backup validation tests and made `js/core/storage.js` a required deployment asset. Grouped 250 food portion checks into one reported test that identifies each failing food and portion. Moved six accidentally nested storage tests out of the serialization test so they run independently.

**Automated testing**

[CI #128](https://github.com/LeonYadiel/maple-protein./actions/runs/52166597984) passed all 48 reported tests. The count fell from 297 because the 250 food checks now occupy one line. All five portions for each of 50 foods still run.

**Manual testing**

On [staging build #34](https://github.com/LeonYadiel/maple-protein-staging/actions/runs/52166874307), the maintainer confirmed that existing logs, the goal, a saved preset and panel preferences survived the upgrade without restoring a backup. Offline logging raised the test total from 76.5 g to 86.5 g. Deleting the entry returned it to 76.5 g after reload. A separate export and restore removed a temporary entry and preserved the original staging records across refresh.

**Learning**

Checking existing records before importing a backup distinguishes a successful upgrade from a successful recovery.

**Next objective**

Separate nutrition behavior from application startup in [#47](https://github.com/LeonYadiel/maple-protein./issues/47). Historical production backup compatibility and release verification remain open under [#48](https://github.com/LeonYadiel/maple-protein./issues/48).

## December 26 | Kaizen — Shared calculator and guarded storage

**Accomplishments**

Moved `calculateProtein` into a module shared by the app and tests. Removed the test harness that extracted code from HTML. Centralized record and panel storage, blocked writes after failed initialization, and added a check for changes since the last read. Backup restoration now validates the file and saves the candidate before replacing active records.

**Challenge and resolution**

Synthetic backups exposed a deletion bug. Filtering by ID could remove multiple records when IDs were missing or repeated. Deleting by the selected record’s original array position preserved the other entries without rewriting historical IDs.

**Testing**

The maintainer verified standard and custom servings, meal totals and offline calculations on [staging build #33](https://github.com/LeonYadiel/maple-protein-staging/actions/runs/52023445385). Simulated storage tests covered failed writes, invalid data and stale snapshots. The staging baseline was saved before the storage rollout.

**Traceability**

[#45](https://github.com/LeonYadiel/maple-protein./issues/45) and [#46](https://github.com/LeonYadiel/maple-protein./issues/46) on `refactor/modular-architecture`.

## December 25 | Kaizen — Extracting the Momiji styles

**Accomplishments**

Moved embedded CSS into theme, base, layout and component stylesheets in the original cascade order. All four became required assets. The combined rules matched the original stylesheet.

**Testing**

[CI #106](https://github.com/LeonYadiel/maple-protein./actions/runs/51863109345) passed. The maintainer compared desktop and mobile layouts, exercised panels and inputs, and confirmed offline styling with all four stylesheets among ten cache entries on [staging build #32](https://github.com/LeonYadiel/maple-protein-staging/actions/runs/51863304840). See [#44](https://github.com/LeonYadiel/maple-protein./issues/44).

## December 23 | Kaizen — Production infrastructure release

**Accomplishments**

Merged [PR #49](https://github.com/LeonYadiel/maple-protein./pull/49) into `main`. Synchronized the refactor branch with the released infrastructure and retained its `refactor/**` CI trigger. The later CSS, calculator and storage changes remain on the refactor branch.

**Testing**

[Production #96](https://github.com/LeonYadiel/maple-protein./actions/runs/51418188047) and [staging #11](https://github.com/LeonYadiel/maple-protein./actions/runs/51418508422) deployed revision `957fd63`. All six staged files matched the expected build, including the staging storage key and cache prefix. [CI #97](https://github.com/LeonYadiel/maple-protein./actions/runs/51420027242) validated the synchronized branch and skipped production deployment.

## December 22 | Kaizen — One offline inventory for both deployments

**Accomplishments**

Connected staging and production to the same preparation script. Added reference checks for HTML, JavaScript imports, CSS and manifest icons. Generated the service worker’s offline inventory from the approved files and checked it in CI.

**Testing**

The maintainer verified offline persistence and an upgrade from test cache v1.5 to v1.6. A deliberately broken v1.7 update left the working cache and saved entry intact.

## December 21 | Kaizen — Testing the deployment package

**Accomplishments**

Added asset preparation to reusable CI validation. Building in a temporary directory exposed the exact files available to the deployment, including which optional modules were absent.

## December 20 | Kaizen — Centralizing asset selection

**Accomplishments**

Introduced `config/app-assets.json` and `scripts/prepare_assets.py`. Required assets must exist. Optional modules can be added incrementally. Validation rejects duplicate entries, unsafe paths, symbolic links and unsupported file types before copying.

## December 18 | Kaizen — Preparing staging for modules

**Accomplishments**

Extended staging to handle separate CSS and JavaScript files, apply the staging storage key inside modules and remove obsolete module files. Extended CI to check external scripts alongside inline JavaScript.

**Traceability**

[Modular migration tracker #40](https://github.com/LeonYadiel/maple-protein./issues/40) and infrastructure issues #41–43.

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
