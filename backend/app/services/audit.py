from sqlalchemy.orm import Session

from app.core.security import Actor
from app.models import AuditLog


def record(db: Session, actor: Actor, action: str, entity_type: str, entity_id=None, **details) -> None:
    """Adds an audit row to the current transaction; the caller commits."""
    db.add(AuditLog(actor_id=actor.id, actor_name=actor.name, actor_role=actor.role, action=action, entity_type=entity_type, entity_id=str(entity_id) if entity_id else None, details=details))
