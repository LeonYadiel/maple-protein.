# Maple Protein | Architecture and deployment ⚙️

Snapshot as of December 16, 2026. This is a static progressive web application (PWA), not a backend-hosted nutrition service.

## Application components

| Component | Responsibility |
| --- | --- |
| index.html | UI, food filtering, protein calculation, history, presets and backup/restore |
| data/foods.json | 50 categorized foods; provisional nutrient estimates per 100 g |
| manifest.webmanifest | PWA identity, icons and theme |
| sw.js | Offline caching and network-first fallback |
| icon-192.png / icon-512.png | Installable application icons |
| scripts/configure_staging.py | Apply staging storage and cache configuration |
| .github/workflows/validate.yml | Reusable JavaScript and food database validation |
| .github/workflows/ci.yml | CI triggers and production deployment |
| .github/workflows/staging.yml | Manual staging promotion |

## Environment flow

```text
Feature/fix branch -> push CI
        |
        v
Trusted main staging workflow -> resolve source SHA -> validate
        -> prepare allowlisted files -> configure staging
        -> verify cache SHA -> push staging repo -> Pages
        |
        v
Manual QA -> PR validation -> merge main -> production Pages
```

Production: https://leonyadiel.github.io/maple-protein./
Staging: https://leonyadiel.github.io/maple-protein-staging/

## Deployment controls
- Production deployment requires successful validation and a push to main.
- Staging workflow executes from main and resolves the requested branch to an exact commit before validation and checkout.
- Staging-specific configuration is applied using trusted deployment scripts.
- Cache version is derived from the resolved application SHA and checked before transfer.
- Staging uses a protected environment and a scoped credential; never place credentials in source or documentation.
- GitHub Pages publishing and browser activation must be checked after staging transfer.

## Data and calculation
Records are stored locally in the browser. Database foods use a 100 g reference; custom foods use a user-supplied reference serving size. Protein = consumed grams / reference grams × protein per reference serving. Existing historical records are not automatically recalculated.

Staging and production use different storage keys and cache namespaces. They currently share a browser origin, so this is logical isolation, not a security boundary. Back up records before reinstalling or migrating; avoid clearing shared site data.

## Interface state
Five application cards and the nested Food Library use independent native details/summary controls. Daily progress stays visible. Quick Log defaults open; other panels default closed. Panel preferences use a separate localStorage key prefixed with mapleProteinPanelsV1: and scoped to the normalized URL path. This preserves environment-specific preferences without altering nutritional backup data. Storage failure falls back to usable native controls. Collapsing a panel does not remove its contents or reset an in-progress meal.

## Known limitations and roadmap
- CI currently checks syntax and data structure, not comprehensive functional behavior.
- Feature and fix branch push validation are verified; negative validation tests remain pending (#32).
- Production artifact scope and duplicated cache generation logic can be improved.
- Security backlog includes action SHA pinning, scanning, CSP, separate origins and privacy/nutrition review (#27–31).
- Full macro tracking, estimated portions, preset editing and version notifications remain planned.
