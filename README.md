# frisbee-signup

KAUST Frisbee signup, with local browser profiles and a Google Apps Script backend.

## Weekly sessions and local review

The site defaults to English and stores the selected language in this browser.
The homepage shows Monday training at [Pitch 4](https://maps.app.goo.gl/pMdgNQmvps1X4VCE9) from Saturday through Tuesday and Friday pickup at KAUST Stadiums from Wednesday through Friday, in Jeddah time.
The day's session stays visible after signup closes. The homepage checks the date every minute and when the tab becomes visible again.
Selecting a tab or opening `?event=monday` or `?event=friday` keeps that session selected. Open `/` for automatic selection.

| Session | Signup window in Jeddah | Players | Schedule |
| --- | --- | --- | --- |
| Monday | Sat 20:00 to Mon 15:00 | 10–20 | Training 19:30–20:40 and pickup 20:40–21:40 |
| Friday | Wed 15:00 to Fri 15:00 | 12–24 | 5v5 or 7v7 with substitutes from 19:20 until around 21:20, subject to existing air-quality rules |

Signup and cancellation stop at the cutoff. A full session still allows cancellations
until then. Below the minimum the session is cancelled. Friday draws two teams
at 12–23 players or four at 24. With four teams, games are 5v5.

Run `node tests/preview.cjs` and open <http://127.0.0.1:4173/?event=monday> for a
local review. Both windows are open in this preview only. It runs the proxy and
script against in-memory sheets with sample players. No live submissions, chart
library or air-quality feed. Stop with Ctrl+C. Browser settings and saved IDs
persist on this origin, but the preview roster resets when the server restarts.
To review Monday results, run `node tests/preview.cjs 4175 --closed-monday`
and open <http://127.0.0.1:4175/?event=monday>.

### Monday training plan

Between 15:00 and midnight in Jeddah, a confirmed Monday session shows an
expanded 70-minute plan. The status response includes `levelCounts`, the
five anonymous counts for ratings 1 through 5. Only a complete distribution
is used for grouping and the weighted mean. The Monday status also includes
`trainingGroups` with the starting A and B rosters and this week's lead.
Only names are sent for the groups and lead. The lead designates a mentor
for B on site, trains mainly with A and checks in with both groups.
The lead books Pitch 4, sets up the drills and runs practice and the game.

For the first 30 minutes the viewer shows one landscape pitch with B on
the left and A on the right. Both groups throw across its width. After a
5-minute break, the groups share the full pitch for 15 minutes of flow.
If at least half of active registrations include
`stacks`, the last 20 minutes use vertical stack. Otherwise a mean over
3.5 selects vertical stack and end zone, 1.5 through 3.5 selects V-cut
continuations, and a lower mean selects short cuts with light pressure.
Missing ratings leave a provisional plan for the coach to confirm.
The viewer has an independent clock and a 50 × 20 m field. The local
closed-Monday preview uses simulated scores and sample votes.

## Google Apps Script

Use `apps-script/Code.gs` as the full replacement for the supplied backend.
Keep the original Friday registration sheet first. In Apps Script project settings,
set the script property `SHEET_ID` to the existing spreadsheet ID. The web app can
run without an active sheet. Keep both spreadsheet and script timezones at
`Asia/Riyadh` for date columns and history. Keep the weekly `autoArchive` trigger
after the Friday game, for example Saturday 01:00–02:00. For the change from 18
to 20 Monday places, release the compatible website first. The previous frontend
rejects a maximum of 20. Then update the existing Apps Script deployment and
verify both status responses. If the URL changes, update `config.js`.
The Apps Script source and tests are excluded
from Vercel via `.vercelignore`.

Monday signups create a separate `Monday` tab. Filter by `WeekKey` (event date)
and `Status = Active`. `Level` is the single overall rating. `Skills` contains
one to three topic IDs. `basics` = stationary throws, `advanced` = IO and OI,
`moving` = throwing and catching in motion, `stacks` = vertical/horizontal offense,
`defense` = defensive fundamentals, `other` = custom drill in `Comment`,
`any` = no preference (used alone). Only names appear on the public list.
From the Monday cutoff until local midnight, the status endpoint also returns
the number of active players who selected each topic for that session. Multiple
choices count once per topic. Comments and individual choices remain private.
Monday scores and drill choices never contribute to Friday's rankings or teams.

Friday **Analytics** shows an all-time attendance leaderboard. It uses the same
calculation as the `Ranking` sheet and counts each player's active registrations
once per archived Friday. These totals reflect signups and do not verify on-field attendance.
The leaderboard includes only display names and totals. The first ten places
include ties. Expand the list to see every player.

The Monday playbook offers synchronized before-and-after drills in a separate
viewer. Open **Mistakes & corrections** to compare the two routes. After the
cutoff, **Weekly focus** links the most requested specific topics to the same
viewer. Ties are included. No preference and custom comments remain in the
survey totals only. With no positive topic votes, no focus is shown. Closing
the viewer returns to the previous play or guided lesson.
On Friday, the organizer can check pending rows in `RatingReview`, correct the
four ratings on the main sheet before the draw and mark each reviewed row
`Reviewed`. Corrections remain manual. The existing `Archive` tab is preserved.

## Deployment

Deploy the whole repository to Vercel, including `api/signup.js`, `config.js`, and
`vercel.json`. Copying only `index.html` is no longer sufficient. The frontend calls
`/api/signup`; Vercel runs this Node.js function and it forwards requests to the
fixed Apps Script deployment configured in `config.js`.

Google ContentService returns data through a one-time redirect, as described in
[Google's ContentService documentation](https://developers.google.com/apps-script/guides/content#redirects).
The proxy follows that redirect on the server and returns JSON to the browser on
the site's own origin. It does not forward browser cookies or retry registration
POSTs. HTML, timeouts, and missing RegIDs are reported as unconfirmed outcomes,
not proof that the registration failed. Do not resubmit solely because a response
was lost; check the registered players list first.

Profiles save locally when a valid form is submitted, independently of server
confirmation. Only a confirmed response with a RegID displays registration
success. Local profile persistence is not proof of successful registration.

The proxy deadline is 25 seconds, the browser deadline is 30 seconds, and the
Vercel function limit is set to 30 seconds. The Google Sheets backend and Google
Maps link remain; Google login and cloud profile sync have been removed.

## Verification

Run the event, proxy and in-memory spreadsheet checks with Node.js.

```sh
node --test tests/events.test.cjs
```

Browser checks require Playwright and Microsoft Edge (the default browser
channel). Run `node --test tests/signup.browser.cjs`; set
`FRISBEE_PLAYWRIGHT_PATH` if Playwright is not in the normal module search path,
and `FRISBEE_BROWSER_CHANNEL` to use a different installed Playwright channel.
All automated registration requests are mocked; tests do not create live signups.
