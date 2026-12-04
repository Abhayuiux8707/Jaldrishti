# Community frontend ↔ backend field mapping

| Existing UI field/state | API field/entity | Transformation and validation | Endpoint / behavior |
| --- | --- | --- | --- |
| `category` (`flooding`, `flash-flood`, `rising-water`, `landslide`, `blocked-road`, `infrastructure`, `other`) | `Report.category` | Stable string identifiers; API validates the current set and allows the planned rainfall category. UI labels are not persisted in place of identifiers. | `POST /reports`; `GET /reports` |
| Optional description | `Report.description` | Empty value becomes `""`; max 4,000 characters at API. Current form max is shorter. | `POST /reports` |
| Selected area / entered nearby public place | `location_name`, `district`, `state_or_region`, `country_code` | Selected area is approximate; region is mapped from the existing preference label. Manual text stays the place name. Unknown is null. No synthetic coordinate is generated. Nepal is mapped to `NP`; India locations to `IN`. | `POST /reports`; `GET /reports?area=…` |
| Location choice (`approximate`, `manual`, `map`, `unknown`) | `location_precision`, `location_source` | `approximate → area_label/unknown source`; `manual → manual/manual`; `map → map_pin/map_pin`; `unknown → unknown/unknown`. GPS is not enabled. | `POST /reports` |
| No UI severity entry | `reporter_severity`, `severity_assessor` | Remains null; no model or API invents severity. | `POST /reports` |
| Selected photo filename | No backend field | Backend mode disables photo selection because binary upload, malware scanning and retention storage are not configured. Filename is not sent. | Not integrated |
| Local report `id` | `Idempotency-Key` | Per submission UUID-like key prevents accidental retry duplicates; the API returns its own UUID and human-readable `report_number`. | `POST /reports` |
| Local `status=saved_local/sent` | `delivery_state=received`, `verification_state=unverified`, `operational_state=new` | UI maps to “Received by platform”; it never equates receipt with verification or response. Separate states remain in API payload. | `POST /reports` receipt; `GET /reports/{id}` |
| Demo sample timestamps | Server `created_at`, `updated_at` | Real server timestamps use UTC; client formats for display. Demo values are excluded in backend mode. | `GET /reports` |
| Demo timeline | `report_status_history` + `verification_records` | Backend reports don't use the demo status simulator. Public history hides reviewer IDs; authority detail includes audit metadata. | `GET /reports/{id}/history`; protected authority detail |

No credentials, phone numbers, private reporter details, or exact coordinates are currently submitted by the Community app. Anonymous server receipts are cached in local browser storage for the “My activity” page, but there is no account or authenticated ownership system.
