from datetime import datetime, timezone
from typing import Literal
from uuid import UUID

from pydantic import BaseModel, ConfigDict, Field, field_validator, model_validator


def _utc(value):
    """SQLite returns naive datetimes; every stored time is UTC, so label it explicitly."""
    if isinstance(value, datetime) and value.tzinfo is None:
        return value.replace(tzinfo=timezone.utc)
    return value

CATEGORIES = {"flooding", "flash-flood", "rising-water", "landslide", "blocked-road", "infrastructure", "heavy-rainfall-impact", "other"}


class ReportCreate(BaseModel):
    category: str
    title: str | None = Field(default=None, max_length=180)
    description: str = Field(default="", max_length=4000)
    location_name: str | None = Field(default=None, max_length=240)
    location_precision: Literal["gps", "manual", "map_pin", "area_label", "unknown"] = "unknown"
    location_source: Literal["gps", "manual", "map_pin", "unknown"] = "unknown"
    latitude: float | None = Field(default=None, ge=-90, le=90)
    longitude: float | None = Field(default=None, ge=-180, le=180)
    location_accuracy_meters: float | None = Field(default=None, ge=0, le=100_000)
    district: str | None = Field(default=None, max_length=120)
    state_or_region: str | None = Field(default=None, max_length=120)
    country_code: str = Field(default="IN", min_length=2, max_length=2, pattern="^[A-Za-z]{2}$")
    observed_at: datetime | None = None
    reporter_severity: Literal["low", "moderate", "high", "unknown"] | None = None

    @model_validator(mode="after")
    def validate_report(self):
        if self.category not in CATEGORIES:
            raise ValueError("Unsupported category")
        if (self.latitude is None) != (self.longitude is None):
            raise ValueError("Latitude and longitude must be provided together")
        if self.location_precision == "unknown" and (self.latitude is not None or self.longitude is not None):
            raise ValueError("Unknown location cannot include coordinates")
        if self.location_precision in {"gps", "map_pin"} and self.latitude is None:
            raise ValueError("GPS and map pin locations require latitude and longitude")
        if self.observed_at is not None:
            if self.observed_at.tzinfo is None:
                raise ValueError("observed_at must include a timezone")
            self.observed_at = self.observed_at.astimezone(timezone.utc)
        return self


class ReportPatch(BaseModel):
    title: str | None = Field(default=None, max_length=180)
    description: str | None = Field(default=None, max_length=4000)
    location_name: str | None = Field(default=None, max_length=240)
    observed_at: datetime | None = None


class StatusChange(BaseModel):
    dimension: Literal["verification", "operational"]
    new_status: str
    reason: str = Field(min_length=3, max_length=500)
    changed_by: str | None = Field(default=None, max_length=120)  # ignored: the signed-in actor is recorded


class VerificationCreate(BaseModel):
    result: Literal["verified", "rejected", "needs_more_information", "duplicate", "under_review"]
    method: str = Field(min_length=3, max_length=60)
    reviewer_id: str | None = Field(default=None, max_length=120)  # ignored: the signed-in actor is recorded
    reason: str = Field(min_length=3, max_length=500)
    notes: str = Field(default="", max_length=4000)
    evidence_references: list[str] = Field(default_factory=list, max_length=20)
    confidence: float | None = Field(default=None, ge=0, le=1)


class ReportOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: UUID
    report_number: str
    category: str
    title: str
    description: str
    location_name: str | None
    location_precision: str
    location_source: str
    latitude: float | None
    longitude: float | None
    district: str | None
    state_or_region: str | None
    country_code: str
    source_type: str
    delivery_state: str
    verification_state: str
    operational_state: str
    reporter_severity: str | None
    severity_assessor: str | None
    observed_at: datetime | None
    created_at: datetime
    updated_at: datetime

    _aware = field_validator("created_at", "updated_at", "observed_at")(_utc)


class HistoryOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: UUID
    dimension: str
    previous_status: str | None
    new_status: str
    changed_by: str
    actor_type: str
    reason: str
    created_at: datetime

    _aware = field_validator("created_at")(_utc)


class ObservationOut(BaseModel):
    id: UUID
    source: str
    attribution: str
    observation_type: str
    variable: str
    value: float
    unit: str
    observation_time: datetime
    ingestion_time: datetime
    freshness: str

    _aware = field_validator("observation_time", "ingestion_time")(_utc)
    quality_flag: str
    station_id: str | None
    latitude: float | None
    longitude: float | None


class PageMeta(BaseModel):
    page: int
    page_size: int
    total: int
    total_pages: int


class ErrorDetail(BaseModel):
    code: str
    message: str
    request_id: str | None = None
    details: list[dict] | None = None
