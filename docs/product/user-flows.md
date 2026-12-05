# User flows

The key journeys through both apps, end to end. Each flow links to the screens it uses in the [screen gallery](../screens/README.md).

---

## Flow 1: First launch and onboarding (Community)

```mermaid
flowchart LR
  A[Open link] --> B[Splash<br/>logo · tagline · about 1.3 s]
  B --> C[When water rises, minutes matter]
  C --> D[See it? Tell them in seconds]
  D --> E[A real official looks at it]
  E --> F[Be ready before the rain]
  F --> G[Setup: language · district · text size]
  G --> H[Home]
  C -. Skip .-> G
```

Screens: `01-splash` → `02` to `05` onboarding → `06-onboarding-setup` → `07-home`. The splash shows once per visit; onboarding shows only on the first visit.

## Flow 2: Report a hazard

```mermaid
flowchart TB
  A[Tap Report] --> B[1. What: pick an illustrated hazard card<br/>or speak / type and get a suggested type]
  B --> C[2. Where: use my location · pick on map · type a place]
  C --> D[3. Check and send: severity · details · optional name]
  D --> E{Online?}
  E -- yes --> F[Receipt: report number · received · not yet verified]
  E -- no --> G[Saved on phone · sends automatically when back online]
  G --> F
  F --> H[My reports: status updates as reviewers act]
```

Rules this flow keeps:

- **Fewest decisions under stress.** Three steps, big targets, and "Back" always available.
- **AI suggests, the person confirms.** The suggested hazard type shows the words it matched.
- **Honest receipt.** It says "Received", not "Verified", and says help is not dispatched automatically.

Screens: `09-report-what` → `10-report-where` → `19-my-reports`.

## Flow 3: Emergency (SOS)

```mermaid
flowchart LR
  A[SOS button<br/>every screen] --> B[SOS sheet]
  B --> C[Hold to call 112 or 1078 NDMA helpline]
  B --> D[One-tap urgent report: people in danger · water rising fast · landslide]
  B --> X[Share my location · loud alarm · detailed report]
```

Screen: `08-sos`.

## Flow 4: Receive a district alert

```mermaid
sequenceDiagram
  actor Official as Coordinator (console)
  participant System as JALDRISHTI
  actor Person as Person in the district (app)
  Official->>System: Send "Flash flood warning" for Chamoli
  System-->>Person: Within about 20 s: full-screen takeover + vibration
  Person->>Person: Read the actions, call 112 or open safety steps
  Person->>System: "I understand" (stored on the phone)
  System-->>Person: Banner stays on Home until the alert ends or expires
  Official->>System: End alert with reason
  System-->>Person: Banner disappears
```

Screens: console `06-community-alerts` → community `24-alert-takeover` → `23-home-with-alert`.

## Flow 5: Check conditions before travelling

```mermaid
flowchart LR
  A[Map] --> B[What's happening:<br/>reports + hotspots]
  A --> C[Rain ahead:<br/>24 h forecast grid]
  A --> D[Find help:<br/>hospitals · shelters · police]
  A --> E[Live weather:<br/>OpenWeather rain / cloud / wind]
  A --> F[Ask JALDRISHTI:<br/>Will it rain heavily today?]
```

Screens: `11` to `14` map modes, `16-ask-jaldrishti`.

## Flow 6: Review and verify a report (Console)

```mermaid
flowchart TB
  A[Sign in: press Sign in, no credentials in the demo] --> B[Overview]
  B --> C[Review queue: To review tab]
  C --> D[Case file]
  D --> E[Read report · map · nearby reports · forecast · possible duplicates]
  E --> F[Start review]
  F --> G{Decision}
  G --> V[Verified]
  G --> R[Rejected]
  G --> N[Needs more information]
  G --> U[Duplicate of …]
  V & R & N & U --> H[Recorded with reviewer, method and note → audit log]
  H --> I[Reporter sees the new status]
```

Screens: console `01-sign-in` → `02-overview` → `03-review-queue` → `04-case-file` → `09-audit-log`.

## Flow 7: Coordinate the response (Console)

```mermaid
flowchart LR
  A[Verified report] --> B[Acknowledged]
  B --> C[Monitoring]
  C --> D[Response under way<br/>assign team · add notes]
  D --> E[Resolved]
  E --> F[Closed]
  F -. reopen with reason .-> C
```

Screens: `04-case-file`, `05-incident-board`, `07-live-map`.

## Flow 8: Send a district alert (Console)

```mermaid
flowchart LR
  A[Community alerts] --> B[Pick a template:<br/>heavy rain watch · flash flood warning · landslide advisory · evacuation advisory]
  B --> C[Edit level, title, message, actions, duration]
  C --> D[Live preview, exactly as phones will show it]
  D --> E[Send to district]
  E --> F[Active alerts list]
  F --> G[End alert, with reason]
```

Screen: `06-community-alerts`.

## Flow 9: Trust the data (Console)

```mermaid
flowchart LR
  A[Data sources] --> B[Source health: fresh / stale / failing]
  B --> C[Last runs: fetched · inserted · errors]
  A --> D[Not connected yet: river gauges, official warnings<br/>shown as 'Not connected', never faked]
```

Screen: `08-data-sources`.
