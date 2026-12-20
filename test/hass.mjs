// A mock Home Assistant with a greenhouse in the "greenhouse" area: temperature, humidity, soil moisture and light
// sensors, a roof vent (a cover with a position), a watering valve and a next-watering timestamp, and callWS answering
// the recorder's hourly statistics of the temperature over the last 24 hours.
export const st = (entity_id, state, attributes = {}) => ({ entity_id, state, attributes, last_changed: "2026-01-01T00:00:00Z" });

export const HOUR = 3.6e6;

export const makeHass = ({ now = Date.now(), temp = "24.3", soil = "42", vent = "30", watering = "closed", ws = true, ...overrides } = {}) => {
  const dev = (id, device_id) => ({ entity_id: id, platform: "zha", device_id });
  const hass = {
    language: "en",
    locale: { language: "en" },
    themes: { darkMode: false },
    areas: { greenhouse: { area_id: "greenhouse", name: "Greenhouse" }, kitchen: { area_id: "kitchen", name: "Kitchen" } },
    devices: { gh1: { area_id: "greenhouse" }, gh2: { area_id: "greenhouse" }, k1: { area_id: "kitchen" } },
    entities: {
      "sensor.gh_temperature": dev("sensor.gh_temperature", "gh1"),
      "sensor.gh_humidity": dev("sensor.gh_humidity", "gh1"),
      "sensor.gh_soil": dev("sensor.gh_soil", "gh2"),
      "sensor.gh_light": dev("sensor.gh_light", "gh1"),
      "sensor.gh_battery": { ...dev("sensor.gh_battery", "gh1"), entity_category: "diagnostic" },
      "cover.gh_roof_vent": dev("cover.gh_roof_vent", "gh2"),
      "valve.gh_watering": dev("valve.gh_watering", "gh2"),
      "sensor.kitchen_temperature": dev("sensor.kitchen_temperature", "k1"),
    },
    states: {
      "sensor.gh_temperature": st("sensor.gh_temperature", temp, { device_class: "temperature", unit_of_measurement: "°C", friendly_name: "Temperature" }),
      "sensor.gh_humidity": st("sensor.gh_humidity", "68", { device_class: "humidity", unit_of_measurement: "%", friendly_name: "Humidity" }),
      "sensor.gh_soil": st("sensor.gh_soil", soil, { device_class: "moisture", unit_of_measurement: "%", friendly_name: "Soil moisture" }),
      "sensor.gh_light": st("sensor.gh_light", "18200", { device_class: "illuminance", unit_of_measurement: "lx", friendly_name: "Light" }),
      "sensor.gh_battery": st("sensor.gh_battery", "80", { device_class: "battery", unit_of_measurement: "%" }),
      "cover.gh_roof_vent": st("cover.gh_roof_vent", Number(vent) > 0 ? "open" : "closed", { current_position: Number(vent), friendly_name: "Roof vent" }),
      "valve.gh_watering": st("valve.gh_watering", watering, { friendly_name: "Watering" }),
      "sensor.gh_next_watering": st("sensor.gh_next_watering", new Date(now + 2.5 * HOUR).toISOString(), { device_class: "timestamp" }),
      "sensor.kitchen_temperature": st("sensor.kitchen_temperature", "21", { device_class: "temperature", unit_of_measurement: "°C" }),
    },
    calls: [],
    ws: [],
    callService(domain, service, data) {
      this.calls.push([domain, service, data]);
    },
    ...overrides,
  };
  if (ws)
    hass.callWS = async (msg) => {
      hass.ws.push(msg);
      if (msg.type !== "recorder/statistics_during_period") return null;
      const id = msg.statistic_ids[0];
      const start = new Date(msg.start_time).getTime();
      return { [id]: Array.from({ length: 24 }, (_, i) => ({ start: start + i * HOUR, end: start + (i + 1) * HOUR, mean: 14 + 10 * Math.sin((i / 24) * Math.PI) })) };
    };
  return hass;
};
