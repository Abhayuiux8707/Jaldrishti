from dataclasses import dataclass
from datetime import datetime, timezone
import asyncio

import httpx

from app.core.config import settings


class ProviderUnavailable(Exception):
    def __init__(self, message: str, retries: int):
        super().__init__(message)
        self.retries = retries


@dataclass(frozen=True)
class ForecastPoint:
    variable: str
    value: float
    unit: str
    valid_at: datetime
    source_record_id: str
    latitude: float
    longitude: float


class OpenMeteoForecastAdapter:
    """Open-Meteo global model forecast adapter; values are forecasts, never observations or alerts."""
    slug = "open-meteo-forecast"
    name = "Open-Meteo Weather Forecast API"
    provider = "Open-Meteo"
    endpoint = settings.open_meteo_base_url
    # best_match can select models with different update schedules; do not assert a fixed cadence.
    update_frequency_minutes = None
    attribution = "Weather data by Open-Meteo.com; CC BY 4.0 attribution required."
    licence = "CC BY 4.0 data licence; free API is for non-commercial use only."

    async def fetch(self, latitude: float, longitude: float) -> tuple[list[ForecastPoint], dict]:
        if not -90 <= latitude <= 90 or not -180 <= longitude <= 180:
            raise ValueError("Coordinates out of range")
        params = {
            "latitude": latitude, "longitude": longitude, "hourly": "precipitation,temperature_2m,wind_speed_10m",
            "forecast_days": 2, "timezone": "UTC", "timeformat": "iso8601",
        }
        async with httpx.AsyncClient(timeout=httpx.Timeout(20.0, connect=5.0), follow_redirects=False) as client:
            retries = 0
            while True:
                try:
                    response = await client.get(self.endpoint, params=params, headers={"User-Agent": "Jaldrishti/0.1 (community safety prototype)"})
                except httpx.RequestError as exc:
                    if retries >= 2: raise ProviderUnavailable(type(exc).__name__, retries) from exc
                    retries += 1
                    await asyncio.sleep(0.4 * retries)
                    continue
                if response.status_code == 429 or response.status_code >= 500:
                    if retries >= 2: raise ProviderUnavailable(f"Provider returned HTTP {response.status_code}", retries)
                    retries += 1
                    await asyncio.sleep(0.4 * retries)
                    continue
                response.raise_for_status()
                break
            payload = response.json()
        hourly = payload.get("hourly")
        units = payload.get("hourly_units")
        if not isinstance(hourly, dict) or not isinstance(hourly.get("time"), list) or not isinstance(units, dict):
            raise ValueError("Open-Meteo response did not contain the documented hourly arrays.")
        times = hourly["time"]
        variables = {"precipitation": "mm", "temperature_2m": "°C", "wind_speed_10m": "km/h"}
        points = []
        rejected = 0
        for variable, expected_unit in variables.items():
            values = hourly.get(variable)
            if not isinstance(values, list) or len(values) != len(times):
                rejected += len(times)
                continue
            unit = units.get(variable, expected_unit)
            for valid, value in zip(times, values):
                if value is None:
                    rejected += 1
                    continue
                try:
                    valid_at = datetime.fromisoformat(valid.replace("Z", "+00:00")).astimezone(timezone.utc)
                    numeric = float(value)
                except (ValueError, TypeError, AttributeError):
                    rejected += 1
                    continue
                if not (-100 <= numeric <= 100_000):
                    rejected += 1
                    continue
                points.append(ForecastPoint(variable, numeric, unit, valid_at, f"{latitude:.5f}:{longitude:.5f}:{variable}:{valid}", latitude, longitude))
        return points, {"latitude": latitude, "longitude": longitude, "timezone": payload.get("timezone"), "utc_offset_seconds": payload.get("utc_offset_seconds"), "generationtime_ms": payload.get("generationtime_ms"), "rejected_values": rejected, "retries": retries, "data_kind": "numerical_weather_model_forecast", "units": units}
