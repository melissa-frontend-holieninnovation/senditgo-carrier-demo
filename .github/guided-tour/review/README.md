# Carrier demo review · 2 December 2026

The candidate uses the public demo data for upstream revision `c8ecca7b5cdb6c59cb1214503f623d201cd47d17`. The captures show a local Pages build.

| Review | Observed result |
|---|---|
| First visit (AC1) and existing entry links | Fresh Chromium, Firefox and WebKit sessions reached Finish in Dispatcher Day (11 steps), Roster (6), Order Management (10) and Route Planning (4). Restart and keyboard exit worked. |
| Shared pending address | The checkbox initially selected two eligible orders. Clearing it deselected both, and selecting it again restored both. [Shared address](shared-orders.jpg) |
| Protected next stop | In Select Orders mode the imminent stop displayed an ETA and a lock explanation. Inspection remained available. [Protected stop](protected-stop.jpg) |
| Viewer | A test-only Viewer fixture could open order and SKU details. The pending marker offered no assignment action. The public tour does not offer a role switch. |
| Keyboard | In native Safari 27.2 the original tour skipped Remove from example. On the candidate, Shift+Tab from Next reached Remove. Removing Example 02 retained Example 01 and focused its announcement. Tab returned to Next and Enter advanced to List. |
| Responsive layout | Map notes stayed separate at widths of 1440 and 1024. The guide opened in a second tab and the original tour kept its step. The light-theme guide link measured 7.12:1 contrast. [Desktop](map-tour.jpg) · [390px dark guide](mobile-guide.jpg) |
| Role configuration | Six suggested templates, blank role safeguard, individual and module selections, Save As Template, independent copy and assignment were exercised in isolated contexts. The reusable template kept its permissions on reload. Demo roles and person assignments reset on reload. |
| Publication sync (AC8) | Four entry pages and 12 candidate runtime files matched the local prepared inventory. Four entries and ten runtime files matched the existing live release. The candidate needs a fresh live inventory check after its merge and publication. |
