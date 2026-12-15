# Maple Protein | DevOps study notes 📚

A practical certification companion. Each concept connects to an actual project exercise; it is not a complete certification syllabus.

| Concept | Meaning | Project example |
| --- | --- | --- |
| Version control | Track and review changes over time | Git commits and release tags |
| Feature branches | Isolate work from production | Momiji UI and egg categorization |
| Pull requests | Review changes before integration | PR #1 and #34 |
| Branch protection | Enforce integration requirements | Required validation before main merge |
| Continuous integration (CI) | Automatically validate changes | JavaScript syntax and food JSON checks |
| Continuous deployment (CD) | Automatically publish approved changes | Main push deploys GitHub Pages |
| Shift-left testing | Detect defects earlier | Feature/fix push triggers, PR #33 |
| Negative testing | Confirm invalid input or unauthorized operations fail | Dec 9 syntax error test; non-main staging dispatch skipped |
| Regression testing | Check existing behavior after a change | Serving size and staging smoke tests |
| Smoke testing | Quickly verify critical functionality | Production checks after deployment |
| Environment promotion | Move a selected revision to another environment | Manual staging dispatch from main |
| Reusable workflows | Share validation logic across pipelines | validate.yml |
| Immutable revision | Identify exact source content | Resolve source SHA before staging validation |
| Least privilege | Grant only necessary access | Scoped staging deployment credential |
| Secret management | Keep credentials outside source code | Protected staging environment secret |
| Quality gate | Stop progression when a requirement fails | Exact cache SHA verification |
| Fail-fast | Stop early on invalid state | Reject invalid SHA or missing files |
| Root cause analysis | Identify underlying cause of a defect | Reserved GITHUB_SHA caused incorrect cache version |
| Transient failure recovery | Retry suspected temporary failures without unnecessary edits | Pages run #51 recovered on retry; cause unconfirmed |
| Branch synchronization | Integrate latest base changes into work branch | Merge main into egg fix |
| Cache invalidation | Refresh stale cached assets | Commit-based service worker cache versions |
| Separation of concerns | Separate responsibilities | External food JSON and UI logic |
| Backward compatibility | Preserve existing data and behavior | Custom serving-size fix retained saved log structure |
| Technical debt | Track improvements not yet implemented | Cache script centralization and security backlog |

## Quick review questions
1. Why does a successful CI run not guarantee a correct deployment?
2. Why must staging use the resolved source SHA rather than the workflow execution SHA?
3. What prevents a fix-branch push from deploying to production?
4. What is the difference between smoke, regression and negative testing?
5. Why are different localStorage keys not a browser security boundary?

## Current gaps
- Automated functional regression tests (#7).
- Feature-branch CI and remaining negative validation verification (#32).
- Security hardening (#27–31).
- Authoritative nutrition-data verification.
