# Information architecture

Two apps, two audiences, one source of truth. The **Community app** is built for speed under stress: one thumb, poor signal, maybe in the rain. The **Authority console** is built for judgement: dense information, evidence side by side, and every action recorded.

> See every screen: [Screen gallery](../screens/README.md) · How people move through them: [User flows](user-flows.md)

---

## 1. Community app (`/`)

```mermaid
flowchart TB
  Splash[Splash<br/>about 1.3 s, once per visit] --> First{First visit?}
  First -- yes --> OB[Onboarding<br/>4 story slides + setup]
  First -- no --> Home
  OB --> Home

  subgraph Tabs["Bottom navigation (phone) · top navigation (desktop)"]
    Home[Home]
    Map[Map]
    SOS((SOS))
    Report[Report]
    Prepare[Prepare]
  end

  Home --> AlertBanner[District alert banner] --> Takeover[Full-screen alert]
  Home --> Rain[Rain outlook card]
  Home --> Recent[Recent community reports] --> Feed[Community reports] --> Detail[Report detail]
  Home --> Mine[My reports] --> Detail
  Home --> Ask[Ask JALDRISHTI<br/>voice assistant]

  Map --> M1[What's happening]
  Map --> M2[Rain ahead]
  Map --> M3[Find help]
  Map --> M4[Live weather]

  SOS --> SOSSheet[SOS: hold to call 112 / 1078 · urgent report · share location · loud alarm]

  Report --> R1[1. What] --> R2[2. Where] --> R3[3. Check and send] --> Receipt[Receipt] --> Mine

  Prepare --> Guide[Illustrated safety guide<br/>before · during · after]
  Prepare --> Kit[Go-bag checklist]

  Header[Header: district picker · voice · settings] --> Settings[Settings<br/>language · text size · theme · district · data]
  Header --> Help[Get help: emergency numbers]
```

### Navigation model

| Element | Phone | Desktop |
|---|---|---|
| Primary | Bottom bar: Home · Map · **SOS** · Report · Prepare | Top bar: Home · Map · Report · Prepare · Community · My reports |
| SOS | Raised red centre button, always one tap away | Header button |
| Global | Header: district, voice, settings | Same |
| Alerts | Banner on every page + takeover for unseen alerts | Same |

### Content priority on Home

1. Active district alert (if any)
2. Primary actions: **Report** and **SOS**
3. Rain outlook for the next 24 hours, with source and time
4. Recent community reports nearby, with their verification status
5. My reports and preparedness shortcuts

### Labelling rules

- Plain verbs: "Report what you see", "Find help", "I understand".
- A status is never only a colour: it always has a word and an icon (Unverified · Under review · Verified).
- Data always says where it came from: "Open-Meteo forecast · 12 min ago".

---

## 2. Authority console (`/ops/`)

```mermaid
flowchart TB
  SignIn[Sign in<br/>open demo: no credentials needed] --> Overview

  subgraph Sidebar["Sidebar (desktop) · menu drawer (phone)"]
    Overview[Overview]
    Queue[Review queue]
    Incidents[Incidents]
    Alerts[Community alerts]
    LiveMap[Live map]
    Sources[Data sources]
    Audit[Audit log]
  end

  Overview --> KPIs[Workload KPIs · 14-day trend · status mix · weather]
  Queue --> Tabs2[To review · Verified · All · search] --> Case[Case file]
  Case --> Review[Start review → Verify / Reject / Need info / Duplicate]
  Case --> Response[Acknowledged · Monitoring · Response under way]
  Case --> Assign[Assign team] & Note[Add note]
  Case --> Evidence[Evidence signals: nearby reports · forecast · river gauges · official warnings]
  Case --> Dupes[Possible duplicates, with reasons]
  Incidents --> Board[Board: New → Acknowledged → Monitoring → Response → Resolved]
  Alerts --> Compose[Template → edit → live public preview → send] --> Active[Active alerts → end with reason]
  Alerts --> Demo[Demo data: load / clear]
  LiveMap --> Layers[Reports · hotspots (DBSCAN) · rain grid · weather tiles]
  Sources --> Health[Source health · last run · freshness]
  Audit --> Trail[Who did what, when]

  TopBar[Top bar: demo badge · live status · notifications · theme · user]
```

### Roles and what they see

| Role | Review queue | Verify | Incidents | Send alerts | Data sources |
|---|---|---|---|---|---|
| Reviewer | ✓ | ✓ | view + notes | – | view |
| Coordinator | ✓ | ✓ | ✓ assign | ✓ | view |
| Admin | ✓ | ✓ | ✓ | ✓ | ✓ run ingestion |

The open demo signs every visitor in as a **Demo coordinator**.

---

## 3. Shared vocabulary

| Concept | Values the user sees |
|---|---|
| Hazard | Flooding · Flash flood · Rising water · Landslide or debris · Blocked road · Damaged infrastructure · Heavy rain impact · People at risk |
| Reporter severity | Minor · Serious · Dangerous |
| Verification | Unverified · Under review · Verified · Rejected · Needs more information · Duplicate |
| Response | New · Acknowledged · Monitoring · Response under way · Resolved · Closed |
| Alert level | Advisory (be aware) · Watch (be prepared) · Warning (act now) |
| Data freshness | Fresh · Stale · Unknown |
| Districts | Chamoli (Uttarakhand) · Dhemaji (Assam) · Sindhupalchok (Nepal) |
