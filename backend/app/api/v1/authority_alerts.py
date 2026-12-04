"""Community alerts issued by district officials through JALDRISHTI, and presenter controls for demo data.

An alert is a message from a named, signed-in coordinator to everyone in one district. It is recorded in
the audit log, has an expiry, and can be ended early. This is not a national warning feed (IMD/NDMA/DHM),
and the apps say so."""
from datetime import datetime, timedelta, timezone
from typing import Literal
from uuid import UUID

from fastapi import APIRouter, Depends, HTTPException
from pydantic import BaseModel, Field
from sqlalchemy.orm import Session

from app.api.v1.alerts import serialize_alert
from app.core.config import settings
from app.core.security import Actor, require_authority, require_coordinator
from app.db.session import get_db
from app.models import Alert
from app.services import audit
from app.services.demo import clear_demo, has_demo, seed_demo

router = APIRouter(prefix="/authority", tags=["authority alerts"])
DISTRICTS = ("Chamoli", "Dhemaji", "Sindhupalchok")


class AlertIn(BaseModel):
    district: Literal["Chamoli", "Dhemaji", "Sindhupalchok"]
    severity: Literal["advisory", "watch", "warning"]
    category: Literal["flood", "flash-flood", "landslide", "heavy-rain", "evacuation", "other"]
    title: str = Field(min_length=4, max_length=140)
    description: str = Field(min_length=10, max_length=1200)
    actions: list[str] = Field(default_factory=list, max_length=6)
    valid_hours: int = Field(12, ge=1, le=72)
    demo: bool = False


class EndIn(BaseModel):
    reason: str = Field(min_length=3, max_length=300)


@router.get("/alerts")
def list_alerts(_actor: Actor = Depends(require_authority), db: Session = Depends(get_db)):
    rows = db.query(Alert).order_by(Alert.issued_at.desc()).limit(200).all()
    return {"data": [serialize_alert(a) for a in rows]}


@router.post("/alerts", status_code=201)
def issue_alert(body: AlertIn, actor: Actor = Depends(require_coordinator), db: Session = Depends(get_db)):
    now = datetime.now(timezone.utc)
    actions = [a.strip()[:160] for a in body.actions if a.strip()]
    alert = Alert(category=body.category, severity=body.severity, title=body.title.strip(), description=body.description.strip(), origin_type="authority",
                  issued_at=now, valid_from=now, valid_until=now + timedelta(hours=body.valid_hours), state="active", source_reference="JALDRISHTI console",
                  metadata_json={"district": body.district, "issuer": f"{body.district} district control room", "issued_by": actor.name, "actions": actions, "demo": body.demo})
    db.add(alert); db.flush()
    audit.record(db, actor, "alert.issued", "alert", alert.id, district=body.district, severity=body.severity, title=alert.title, demo=body.demo)
    db.commit()
    return {"data": serialize_alert(alert)}


@router.post("/alerts/{alert_id}/end")
def end_alert(alert_id: UUID, body: EndIn, actor: Actor = Depends(require_coordinator), db: Session = Depends(get_db)):
    alert = db.get(Alert, alert_id)
    if not alert: raise HTTPException(404, detail={"code": "alert_not_found", "message": "Alert not found."})
    if alert.state != "active": raise HTTPException(409, detail={"code": "alert_not_active", "message": "This alert is no longer active."})
    alert.state = "ended"; alert.valid_until = datetime.now(timezone.utc)
    alert.metadata_json = {**(alert.metadata_json or {}), "ended_by": actor.name, "end_reason": body.reason}
    audit.record(db, actor, "alert.ended", "alert", alert.id, reason=body.reason, title=alert.title)
    db.commit()
    return {"data": serialize_alert(alert)}


def _demo_allowed():
    if settings.app_env == "production":
        raise HTTPException(403, detail={"code": "demo_disabled", "message": "Demo data controls are turned off in production."})


@router.get("/demo")
def demo_status(_actor: Actor = Depends(require_authority), db: Session = Depends(get_db)):
    return {"data": {"loaded": has_demo(db), "allowed": settings.app_env != "production"}}


@router.post("/demo/seed")
def demo_seed(actor: Actor = Depends(require_coordinator), db: Session = Depends(get_db)):
    _demo_allowed()
    try: result = seed_demo(db)
    except ValueError as exc: raise HTTPException(409, detail={"code": "demo_exists", "message": str(exc)})
    audit.record(db, actor, "demo.loaded", "system", None, **result); db.commit()
    return {"data": result}


@router.post("/demo/clear")
def demo_clear(actor: Actor = Depends(require_coordinator), db: Session = Depends(get_db)):
    _demo_allowed()
    result = clear_demo(db)
    audit.record(db, actor, "demo.cleared", "system", None, **result); db.commit()
    return {"data": result}
