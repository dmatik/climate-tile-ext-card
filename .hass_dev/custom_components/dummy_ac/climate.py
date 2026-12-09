"""Dummy AC climate platform supporting both heating and cooling."""

from __future__ import annotations

from typing import Any

import voluptuous as vol

from homeassistant.components.climate import (
    ATTR_HVAC_MODE,
    ATTR_TARGET_TEMP_HIGH,
    ATTR_TARGET_TEMP_LOW,
    PLATFORM_SCHEMA,
    ClimateEntity,
    ClimateEntityFeature,
    HVACAction,
    HVACMode,
)
from homeassistant.const import (
    ATTR_TEMPERATURE,
    CONF_NAME,
    CONF_UNIQUE_ID,
    STATE_UNAVAILABLE,
    STATE_UNKNOWN,
    UnitOfTemperature,
)
from homeassistant.core import Event, EventStateChangedData, HomeAssistant, callback
from homeassistant.helpers import config_validation as cv
from homeassistant.helpers.entity_platform import AddEntitiesCallback
from homeassistant.helpers.event import async_track_state_change_event
from homeassistant.helpers.typing import ConfigType, DiscoveryInfoType

CONF_TARGET_SENSOR = "target_sensor"
CONF_MIN_TEMP = "min_temp"
CONF_MAX_TEMP = "max_temp"
CONF_TARGET_TEMP = "target_temp"
CONF_TARGET_TEMP_LOW = "target_temp_low"
CONF_TARGET_TEMP_HIGH = "target_temp_high"
CONF_CURRENT_TEMP = "current_temp"
CONF_INITIAL_HVAC_MODE = "initial_hvac_mode"

DEFAULT_NAME = "Dummy AC"

PLATFORM_SCHEMA = PLATFORM_SCHEMA.extend(
    {
        vol.Optional(CONF_NAME, default=DEFAULT_NAME): cv.string,
        vol.Optional(CONF_UNIQUE_ID): cv.string,
        vol.Optional(CONF_TARGET_SENSOR): cv.entity_id,
        vol.Optional(CONF_MIN_TEMP, default=16.0): vol.Coerce(float),
        vol.Optional(CONF_MAX_TEMP, default=30.0): vol.Coerce(float),
        vol.Optional(CONF_TARGET_TEMP, default=22.0): vol.Coerce(float),
        vol.Optional(CONF_TARGET_TEMP_LOW, default=20.0): vol.Coerce(float),
        vol.Optional(CONF_TARGET_TEMP_HIGH, default=25.0): vol.Coerce(float),
        vol.Optional(CONF_CURRENT_TEMP, default=22.4): vol.Coerce(float),
        vol.Optional(CONF_INITIAL_HVAC_MODE, default=HVACMode.COOL): vol.In(
            [HVACMode.OFF, HVACMode.HEAT, HVACMode.COOL, HVACMode.HEAT_COOL]
        ),
    }
)


async def async_setup_platform(
    hass: HomeAssistant,
    config: ConfigType,
    async_add_entities: AddEntitiesCallback,
    discovery_info: DiscoveryInfoType | None = None,
) -> None:
    """Set up the Dummy AC climate platform."""
    async_add_entities([DummyACClimate(config)])


class DummyACClimate(ClimateEntity):
    """Representation of a dummy AC climate entity supporting heat and cool."""

    _attr_has_entity_name = False
    _attr_temperature_unit = UnitOfTemperature.CELSIUS
    _attr_target_temperature_step = 0.5
    _attr_hvac_modes = [
        HVACMode.OFF,
        HVACMode.HEAT,
        HVACMode.COOL,
        HVACMode.HEAT_COOL,
    ]
    _attr_supported_features = (
        ClimateEntityFeature.TARGET_TEMPERATURE
        | ClimateEntityFeature.TARGET_TEMPERATURE_RANGE
        | ClimateEntityFeature.TURN_ON
        | ClimateEntityFeature.TURN_OFF
    )

    def __init__(self, config: ConfigType) -> None:
        """Initialize the dummy AC entity."""
        self._attr_name = config[CONF_NAME]
        self._attr_unique_id = config.get(CONF_UNIQUE_ID)
        self._sensor_entity_id: str | None = config.get(CONF_TARGET_SENSOR)
        self._attr_min_temp = config[CONF_MIN_TEMP]
        self._attr_max_temp = config[CONF_MAX_TEMP]
        self._attr_target_temperature = config[CONF_TARGET_TEMP]
        self._attr_target_temperature_low = config[CONF_TARGET_TEMP_LOW]
        self._attr_target_temperature_high = config[CONF_TARGET_TEMP_HIGH]
        self._attr_current_temperature = config[CONF_CURRENT_TEMP]
        self._attr_hvac_mode = config[CONF_INITIAL_HVAC_MODE]
        self._last_active_mode: HVACMode = (
            self._attr_hvac_mode
            if self._attr_hvac_mode != HVACMode.OFF
            else HVACMode.COOL
        )
        self._update_hvac_action()

    async def async_added_to_hass(self) -> None:
        """Track target_sensor state changes when configured."""
        await super().async_added_to_hass()
        if not self._sensor_entity_id:
            return

        state = self.hass.states.get(self._sensor_entity_id)
        if state is not None:
            self._update_temp_from_state(state.state)

        self.async_on_remove(
            async_track_state_change_event(
                self.hass,
                [self._sensor_entity_id],
                self._async_sensor_changed,
            )
        )

    @callback
    def _async_sensor_changed(self, event: Event[EventStateChangedData]) -> None:
        """Handle temperature sensor state changes."""
        new_state = event.data.get("new_state")
        if new_state is None:
            return
        self._update_temp_from_state(new_state.state)
        self.async_write_ha_state()

    def _update_temp_from_state(self, raw_state: str) -> None:
        """Parse numeric temperature from sensor state if valid."""
        if raw_state in (STATE_UNAVAILABLE, STATE_UNKNOWN):
            return
        try:
            self._attr_current_temperature = float(raw_state)
        except ValueError:
            return
        self._update_hvac_action()

    def _update_hvac_action(self) -> None:
        """Compute realistic hvac_action from mode, current temp, and targets."""
        mode = self._attr_hvac_mode
        current = self._attr_current_temperature

        if mode == HVACMode.OFF:
            self._attr_hvac_action = HVACAction.OFF
            return

        if current is None:
            self._attr_hvac_action = HVACAction.IDLE
            return

        if mode == HVACMode.HEAT:
            target = self._attr_target_temperature
            self._attr_hvac_action = (
                HVACAction.HEATING
                if target is not None and current < target
                else HVACAction.IDLE
            )
        elif mode == HVACMode.COOL:
            target = self._attr_target_temperature
            self._attr_hvac_action = (
                HVACAction.COOLING
                if target is not None and current > target
                else HVACAction.IDLE
            )
        elif mode == HVACMode.HEAT_COOL:
            low = self._attr_target_temperature_low
            high = self._attr_target_temperature_high
            if low is not None and current < low:
                self._attr_hvac_action = HVACAction.HEATING
            elif high is not None and current > high:
                self._attr_hvac_action = HVACAction.COOLING
            else:
                self._attr_hvac_action = HVACAction.IDLE

    async def async_set_hvac_mode(self, hvac_mode: HVACMode) -> None:
        """Set new target hvac mode."""
        self._attr_hvac_mode = hvac_mode
        if hvac_mode != HVACMode.OFF:
            self._last_active_mode = hvac_mode
        self._update_hvac_action()
        self.async_write_ha_state()

    async def async_set_temperature(self, **kwargs: Any) -> None:
        """Set new target temperature(s)."""
        if ATTR_HVAC_MODE in kwargs:
            self._attr_hvac_mode = kwargs[ATTR_HVAC_MODE]
            if self._attr_hvac_mode != HVACMode.OFF:
                self._last_active_mode = self._attr_hvac_mode

        if ATTR_TEMPERATURE in kwargs:
            self._attr_target_temperature = float(kwargs[ATTR_TEMPERATURE])
        if ATTR_TARGET_TEMP_LOW in kwargs:
            self._attr_target_temperature_low = float(kwargs[ATTR_TARGET_TEMP_LOW])
        if ATTR_TARGET_TEMP_HIGH in kwargs:
            self._attr_target_temperature_high = float(kwargs[ATTR_TARGET_TEMP_HIGH])

        self._update_hvac_action()
        self.async_write_ha_state()

    async def async_turn_on(self) -> None:
        """Turn the entity on using the last active mode."""
        await self.async_set_hvac_mode(self._last_active_mode)

    async def async_turn_off(self) -> None:
        """Turn the entity off."""
        await self.async_set_hvac_mode(HVACMode.OFF)
