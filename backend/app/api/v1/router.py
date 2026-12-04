from fastapi import APIRouter
from app.api.v1.alerts import router as alerts_router
from app.api.v1.auth import router as auth_router
from app.api.v1.authority import router as authority_router
from app.api.v1.environmental import router as environmental_router
from app.api.v1.map_data import router as map_router
from app.api.v1.reports import router as reports_router
from app.api.v1.sources import router as sources_router
from app.api.v1.help_points import router as help_router
from app.api.v1.weather import router as weather_router
from app.api.v1.authority_alerts import router as authority_alerts_router

router=APIRouter(prefix="/api/v1")
router.include_router(auth_router)
router.include_router(reports_router)
router.include_router(alerts_router)
router.include_router(environmental_router)
router.include_router(sources_router)
router.include_router(authority_router)
router.include_router(map_router)
router.include_router(help_router)
router.include_router(weather_router)
router.include_router(authority_alerts_router)
