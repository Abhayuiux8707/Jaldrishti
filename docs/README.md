# JALDRISHTI documentation

Start with the [project README](../README.md) for the live links and a two-minute tour.

## Architecture
| Document | Read it to understand |
| --- | --- |
| [High-level design (HLD)](architecture/hld.md) | What the system is made of, how it is deployed, and why |
| [Low-level design (LLD)](architecture/lld.md) | Modules, data model, state machines, API, sequences, security |

## Product and design
| Document | Read it to understand |
| --- | --- |
| [Information architecture](product/information-architecture.md) | Sitemaps of both apps, navigation, roles, vocabulary |
| [User flows](product/user-flows.md) | The nine key journeys, step by step |
| [Screen gallery](screens/README.md) | Every screen, phone and desktop, for both apps |
| [UX blueprint v1.1](product/ux-blueprint-v1.1.md) | Earlier design refinements and their reasoning |

## Reference
| Document | Contents |
| --- | --- |
| [API reference](reference/api.md) | Endpoints and response format |
| [Environmental sources](reference/environmental-sources.md) | Weather data sources and licences |
| [Frontend–backend mapping](reference/frontend-backend-mapping.md) | Which screen calls which endpoint |
| [System diagrams v1](reference/system-diagrams-v1.md) | The first architecture sketches (superseded by HLD/LLD) |

## Maintaining the screenshots
With the API and web app running locally (`npm run dev:api` and `npm run dev`) and a coordinator account in `backend/dev-login.local.txt`:

```powershell
backend\.venv\Scripts\python.exe -m pip install websockets
backend\.venv\Scripts\python.exe scripts\capture_screens.py . docs\screens
backend\.venv\Scripts\python.exe scripts\build_gallery.py docs\screens
```

The capture script drives headless Microsoft Edge. It briefly sends one demo flash-flood alert to capture the alert screens, then ends it.
