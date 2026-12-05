# JALDRISHTI Community UX Blueprint — v1.1 refinements

This note refines the Community UX Blueprint pasted for review. It resolves the pilot scope and core safety interactions before screen-by-screen specification begins. It does not authorize or describe frontend implementation.

## 1. Pilot scope

- **Primary hazards:** flood and flash flood.
- **Related reports:** landslide and flood-related road obstruction may be reported as adjacent incidents. They do not imply a complete landslide or all-hazards guidance product in this pilot.
- **Related warnings and guidance:** include them only when they are directly relevant, regionally applicable, and supported by an identified official source. Standalone storm, lightning, and other hazard modules remain out of initial scope.
- **Regions:** Uttarakhand, Assam, and Nepal remain the initial geographies. Data sources, emergency help, language, and terminology must be region-configurable; do not assume one country's services or alert authority apply across all three.

## 2. Situation model: hazard and data are separate

Every situation view communicates two independent facts:

1. **Hazard state:** no active verified alert, advisory, warning, or critical alert.
2. **Information state:** fresh, delayed/stale, unavailable, or incomplete, with source and update time wherever available.

Location matching is a third qualifier: selected area, approximate match, precise device location (only with permission), or unknown. It must not be implied when the system cannot establish it.

### Home language rules

- If a current source has checked the selected area and reports no active alert, say **“No active verified alert for this area”**, show the source and check/update time, and retain a brief reminder that absence of an alert does not guarantee safety.
- If no current source is available, say **“Current alert status unavailable”**. Never render that state as normal conditions or an all-clear.
- Keep an active, still-valid warning visible when its data becomes stale; add a prominent stale/delayed label and its last update time rather than silently removing it.
- Show the affected area and alert issuer, issued time, latest update, validity period when supplied, and the action appropriate to that alert. Safety-critical actions use explicit text and icons; color is supplementary.

## 3. Reporting: fast path first, detail afterward

The under-20-second goal is a measurable target for a **basic report**, not for the full evidence-rich flow.

### Basic report

1. Choose what was seen: flooding, water rising, or another supported incident.
2. Confirm where it was seen using an explicit choice: current location (permission requested at this point), selected area (clearly approximate), search/map/landmark, or location unknown.
3. Review the short summary and submit.
4. Offer photo, voice, and a short description as optional additions before sending when practical, or as an addendum after a basic report is saved.

Do not silently attach precise location. Do not block a report solely because GPS, a photo, voice, or a long description is unavailable. If location is unknown, explain that this may make the report harder to act on and let the person continue.

Before submission, distinguish a community observation from an emergency or rescue request. Do not promise that responders received or acted on it until the system can confirm that event.

### Report lifecycle language

Use only states backed by an actual event:

`Draft → Saved on this device → Queued → Sending → Received → Under review → Verified / Not verified → Response update → Resolved / Closed`

Some reports will skip states. “Received” means the service accepted the report; it does not mean the report is verified or help is on the way. A failed send keeps the report available and offers a clear retry path. Offline storage and sync are later implementation milestones, but their user-facing states are part of the design contract.

## 4. P0 help experience

Add a minimal **Get help** path to P0 alongside Home, alert details, guidance, and reporting. It should be reachable from the home screen and from critical alert/guidance contexts without relying on Co-Pilot.

- Show region-appropriate emergency contacts only after the number, destination, jurisdiction, and source have been verified for that region.
- A call action is explicit and user-initiated. If no verified number or service is configured, say so plainly and offer the verified local authority channel when one exists; never invent a number.
- Keep the distinction between general emergency help, shelter information, and submitting a community report clear.
- Shelter/facility markers describe a place, not a guarantee of safety. Show current operational status, source, and confirmation time; use **Unknown** when current status is unavailable. Never infer capacity, access, or an open route.

## 5. Navigation and assistance

- Keep the four primary mobile destinations: **Home, Explore, Report, Prepare**.
- Make **My Activity / My reports** discoverable without requiring sign-in or hunting through a generic “More” menu: link it from Home and every report confirmation/detail, with a consistent secondary entry in the app navigation/profile area.
- Keep Co-Pilot available contextually, but visually secondary to verified alert actions, Get help, and direct reporting. In critical states it must not cover or delay these actions.
- Map marker selection opens a dismissible detail sheet. Preserve the map context and provide list-based alternatives for poor connectivity, screen readers, and users who cannot use a spatial view.

## 6. Trust, safety content, and sources

For each alert, safety instruction, shelter, and verification claim, the eventual product data contract identifies its source, responsible issuer/verifier, applicable region, effective/update time, and freshness policy. Use approved, region-appropriate guidance for action text. Show uncertainty and missing coverage directly; do not let an AI response become an alert source or imply that emergency services were contacted.

Visual reference links in the original blueprint are inspiration only. They do not validate hazard data, safety guidance, shelters, routes, or emergency contacts.

## 7. Next design artifact

The next artifact is a screen-by-screen interaction specification for **P0 only**:

1. First-use language and optional location setup.
2. Home across hazard and information states.
3. Alert detail and “why am I seeing this?” source view.
4. Flood and flash-flood guidance, including an urgent-action variant.
5. Basic report, optional detail/evidence, review, send result, and report tracking.
6. Get help and verified contact/shelter states.

For each flow, specify entry points, content hierarchy, actions and transitions, data and provenance, permission timing, and applicable loading, empty, stale, unavailable, offline, and error states. Co-Pilot, the authority dashboard, richer preparedness, and other standalone hazards remain outside this P0 specification.
