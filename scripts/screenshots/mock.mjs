// The mock home of the screenshots and animations: a greenhouse area with temperature, humidity, soil moisture and
// light sensors, a roof vent (a cover with its position), a watering valve and the next watering, and the recorder's
// hourly statistics of the temperature over the last 24 hours. The clock is fixed, so that a capture only changes when
// the card does.
const st = (entity_id, state, attributes = {}) => ({ entity_id, state, attributes, last_changed: "2026-12-20T00:00:00Z" });

const NOW = new Date(2026, 11, 20, 15, 30).getTime();
const HOUR = 3.6e6;

// `scene`: good (vents 30 % open), warm (vents wide open), too_hot, cold (vents closed), dry (the soil dry, the plants
// drooping), watering (the valve open).
const SCENES = {
  good: { temp: 24.3, hum: 68, soil: 42, lux: 18200, vent: 30, water: "closed", peak: 27 },
  warm: { temp: 27.6, hum: 61, soil: 39, lux: 41500, vent: 100, water: "closed", peak: 29 },
  too_hot: { temp: 33.8, hum: 48, soil: 36, lux: 52000, vent: 100, water: "closed", peak: 34 },
  cold: { temp: 11.2, hum: 82, soil: 51, lux: 3100, vent: 0, water: "closed", peak: 13 },
  dry: { temp: 23.1, hum: 55, soil: 21, lux: 22800, vent: 20, water: "closed", peak: 26 },
  watering: { temp: 22.8, hum: 72, soil: 38, lux: 16400, vent: 20, water: "open", peak: 25 },
};

// The temperature of each hour of the last day, coolest at night: the same at every run.
const series = (v) => Array.from({ length: 24 }, (_, i) => Math.round((v.peak - 9 + 9 * Math.sin(((i - 2) / 24) * Math.PI) + 0.4 * Math.sin(i * 1.7)) * 10) / 10);

export const pageScript = () => `(() => {
  const N = ${NOW};
  const R = Date;
  window.Date = class extends R {
    constructor(...a) { super(...(a.length ? a : [N])); }
    static now() { return N; }
  };
  window.__ws = async function (msg) {
    return msg.type === "recorder/statistics_during_period" ? (this.__ws?.stats ?? null) : null;
  };
})();`;

export const setup = (s) => {
  const v = SCENES[s.scene];
  const dev = (id, device_id) => ({ entity_id: id, platform: "zha", device_id });
  const start = new Date(NOW);
  start.setMinutes(0, 0, 0);
  const first = start.getTime() - 24 * HOUR;
  const rows = series(v).map((mean, i) => ({ start: first + i * HOUR, end: first + (i + 1) * HOUR, mean }));
  return {
    hass: {
      language: "en",
      locale: { language: "en", time_format: "24" },
      areas: { greenhouse: { area_id: "greenhouse", name: "Greenhouse" } },
      devices: { gh: { area_id: "greenhouse" } },
      entities: Object.fromEntries(["sensor.gh_temperature", "sensor.gh_humidity", "sensor.gh_soil", "sensor.gh_light", "cover.gh_roof_vent", "valve.gh_watering"].map((id) => [id, dev(id, "gh")])),
      states: {
        "sensor.gh_temperature": st("sensor.gh_temperature", String(v.temp), { device_class: "temperature", unit_of_measurement: "°C", friendly_name: "Greenhouse temperature" }),
        "sensor.gh_humidity": st("sensor.gh_humidity", String(v.hum), { device_class: "humidity", unit_of_measurement: "%", friendly_name: "Greenhouse humidity" }),
        "sensor.gh_soil": st("sensor.gh_soil", String(v.soil), { device_class: "moisture", unit_of_measurement: "%", friendly_name: "Soil moisture" }),
        "sensor.gh_light": st("sensor.gh_light", String(v.lux), { device_class: "illuminance", unit_of_measurement: "lx", friendly_name: "Greenhouse light" }),
        "cover.gh_roof_vent": st("cover.gh_roof_vent", v.vent ? "open" : "closed", { current_position: v.vent, friendly_name: "Roof vent" }),
        "valve.gh_watering": st("valve.gh_watering", v.water, { friendly_name: "Watering" }),
        "sensor.gh_next_watering": st("sensor.gh_next_watering", new Date(NOW + 2.5 * HOUR).toISOString(), { device_class: "timestamp" }),
      },
      __ws: { stats: { "sensor.gh_temperature": rows } },
    },
    config: { area: "greenhouse", next_watering: "sensor.gh_next_watering", watering_duration: 12, ...s.config },
    open: s.open,
  };
};
