# Recomp tracker — source

The live app is the single `index.html` in the repo root (GitHub Pages). It is **built** from the files in `src/`. Edit `src/`, never the compiled script inside index.html.

## Rebuild
```
cd app-src
npm install          # once
node build.js        # rewrites ../index.html (keeps its Supabase keys / head, replaces only the app script)
```
Then commit `index.html` and `app-src/` together.

## Files
| File | What it holds |
|---|---|
| 01_dates.jsx | Riyadh-time date helpers |
| 02_plan.jsx | Phases (cut / ramadan / maintain / bulk), training days, exercises (fixed ids), alternatives, schedule, measurements, default settings |
| 03_numbers.jsx | Number helpers, walking kcal estimate |
| 04_store.jsx | **Data layer**: schema v6, tidy-up, merge, edits, reads |
| 04b_push.jsx | Notifications: subscribe, rest alerts, daily status |
| 05_app.jsx | App shell: sign-in, cloud sync, phase timeline, actions |
| 06_ui.jsx | Styles and shared UI pieces |
| 07–10 | Screens: Today, Week, Progress, Plan |
| 99_mount.jsx | Mounts the app |

## Data (Supabase `logs` table: user_id, payload jsonb, updated_at)
One JSON document per user in `payload`:
- `days["YYYY-MM-DD"]` — weight, steps, kcal, protein, water (ml), sleep (hours), swap, pair, gapOk, refeed, subs ({plannedId: altId}), note, exNotes ({exerciseId: text}), missedOk, `lifts[exerciseId] = [{w, r, done}]`, `walks = [{type, min, speed, incline, hr, kcal}]`, `_t`
- `measurements[id]` — date + body measurements, `_t`, `deleted`
- `settings` — start, startWeight, goalWeight, waistBase, waistGoal (also the bulk gate), ramadanStart, ramadanEnd, bedtime, bridgeWeeks, bulkWeeks, refeedDow, `deload: {cut, ramadan, bulk}`, `pins`, `rev`, `_t`

Rules that keep it clean:
- Exercise ids never change; rename with `n:` only. Retired exercises stay in `RETIRED_EX` so history keeps its names.
- New settings fields need no Supabase change — they live inside the JSON.
- Sync = fetch → `upgrade` (tidy) → merge (newest `_t` wins per day / measurement / settings) → save.
- If the shape ever has to change: bump `SCHEMA_VERSION` and add a migration step in `04_store.jsx`. Keep reading old versions.

## Phases
Automatic by date: CUT (start → day before Ramadan) → RAMADAN (gentle cut) → MINI-CUT (only while waist > goal after Eid) → MAINTAIN (4 weeks) → BULK. Weeks run Saturday → Friday.

## Releases and going back
1. Raise `APP_VERSION` in `02_plan.jsx`, add an entry to `CHANGELOG.md`.
2. Build, test, commit, push, then add `vN <commit>` to VERSIONS and push that too.
3. To go back: `./restore.sh vN`, commit, push. Keep new data fields optional so older versions can still read the logs.
