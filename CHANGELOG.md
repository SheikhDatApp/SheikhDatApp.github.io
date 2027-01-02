# Change log

Newest first. Every release is listed with its commit in `VERSIONS`. To go back: `./restore.sh v30`, then commit and push. Your logs live in Supabase and are not touched.

## v32 · 2 Jan 2027
- Goals: a set you lowered last time builds from its own weight; at the top of the range, one set at that weight moves up
- Goals: the weight comes down only after two weak sessions in a row (was one)
- Goals: a set that fell below the range asks for 2 more reps, not straight back to the bottom of the range
- Sets logged without signal are sent as soon as the signal is back

## v31 · 2 Jan 2027
- Clean-up, the screens stay the same
- Removed: old-format data conversion, fixed starting weights from 7 Dec, two unused swap exercises, styles of retired designs
- Swaps inside one week no longer store the partner date
- The night reminder no longer asks for steps (they are optional)
- Added: version number at the bottom of Settings, this change log, restore points

## v30 · 2 Jan 2027
- Yesterday line with Log it and ✕ when calories or protein are missing
- Finish training 2 h before sleep (was 1 h)
- Removed the advice to add walking minutes

## v29 · 2 Jan 2027
- Biceps + triceps as one pair card (30 s between, 90 s after the round), with Split and Pair
- Typo guard: red check for impossible reps or weights, and on the daily tiles
- Goals come from reps only; the Easy / Right / Grinder rating is removed
- A failed heavier weight no longer becomes the next goal
- Pec Deck on Upper B, Cable Woodchop removed, Lower B warm-ups changed
- Treadmill 20 min, steps minimum 8,000, higher day replaces cheat meal, caffeine stops 8 h before sleep
- Goal date 24 March, 4 weeks of maintenance

## v28 · 2 Jan 2027
- Rep goal for each set, smarter weight steps, deload weeks skipped when setting goals
- Water log on Today, average on Week
- Walk days 30 min

## v27 · 31 Dec 2026
- Gym time on the day card
- Sets done, time left and progress bar next to WORKOUT

## v26 · 29 Dec 2026
- Trained days are locked in shuffle; reset keeps them

## v25 · 29 Dec 2026
- Settings button on every tab
- Emoji day labels on Week
- Swap arrows only while shuffling

## v24 · 28 Dec 2026
- Shuffle: tap two days to swap, undo step by step

## v23 · 18 Dec 2026
- Smart sync (skip full download when unchanged), keepalive background sends, rest alert bell + retry, sync on close, tidy empty warm-ups

## v22 · 18 Dec 2026
- Notifications v3: flush status on background, re-schedule rest alert on background, merged Saturday alert, smarter text, failure warning

## v21 · 18 Dec 2026
- Notifications v2: tiny status instead of full log (cuts data ~99%), auto re-subscribe, rest alert 3 s early, tap opens the right place

## v20 · 18 Dec 2026
- Notifications: make Send a test actually send, add feedback for on/off/test

## v19 · 18 Dec 2026
- Push notifications: reminders + rest-over (service worker, manifest, Supabase function)

## v18 · 17 Dec 2026
- Research-based rest times, next-exercise timer, iPhone timer overlap fix

## v17 · 9 Dec 2026
- Roadmap: show plan-today point and plan vs you gap

## v16 · 9 Dec 2026
- Deload banner needs both lifts down and short sleep; tidy tips and Week message

## v15 · 9 Dec 2026
- Add Hanging Knee Raise (Lower A) and Cable Woodchop (Lower B); move Calf Press after Leg Press

## v14 · 9 Dec 2026
- Missed-session card waits until wake time before flagging yesterday

## v13 · 9 Dec 2026
- Monthly check on every 4th Saturday: photos checkbox, arm and thigh

## v12 · 9 Dec 2026
- Plan tabs order: Day · Roadmap · Training · Rules (opens on Day)

## v11 · 9 Dec 2026
- Day schedule as deadline bars; Settings uses wake time (fixed 8 h sleep)

## v10 · 9 Dec 2026
- Settings sheet: grouped rows (Goals · Schedule · Data), tap to edit

## v9 · 9 Dec 2026
- Plan tab redesign: Roadmap · Training · Day · Rules

## v8 · 9 Dec 2026
- Warm-up sets, exercise history chart, new-best records, early-deload check

## v7 · 9 Dec 2026
- New app icon (teal dumbbell PNG), home-screen name and dark status bar

## v6 · 9 Dec 2026
- Explain Easy / Right / Grinder with a short line under each

## v5 · 9 Dec 2026
- Rest timer, last-set effort rating, copy-week summary, data backup

## v4 · 9 Dec 2026
- Keep 'Log this day' on after leaving the app (until Done or 12 h)

## v3 · 9 Dec 2026
- Revert day-ends-at cutoff (back to midnight day change)

## v2 · 9 Dec 2026
- Day ends at 6 am by default (adjustable in Settings)

## v1 · 8 Dec 2026
- Add app source (app-src) for future builds
