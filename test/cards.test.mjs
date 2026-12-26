import assert from "node:assert/strict";
import { test } from "node:test";
import { makeHass } from "./hass.mjs";
import { fakeNode, load } from "./load.mjs";

const NOW = new Date(2026, 11, 20, 15, 30).getTime();
const gh = load({ now: NOW });
const { cards } = gh;
const json = (v) => JSON.parse(JSON.stringify(v));
const settle = () => new Promise((r) => setTimeout(r, 0));

// A card whose shadow root answers every selector with nodes recording their click listeners; the temperature's
// history fetched (callWS) before the test reads it.
const make = async (tag, config, hass = makeHass({ now: NOW })) => {
  const card = new cards[tag]();
  card.attachShadow();
  const nodes = {};
  // No <ha-card> yet at each draw: the whole card is written, for the tests to read.
  card.shadowRoot.querySelector = (s) => (s === "ha-card" ? null : (nodes[s] ||= fakeNode()));
  card.setConfig({ type: `custom:${tag}`, ...config });
  card.hass = hass;
  await settle();
  await settle();
  return card;
};
const AREA = { area: "greenhouse", next_watering: "sensor.gh_next_watering" };

test("both cards are registered, with their editors and a picker entry", () => {
  for (const tag of ["greenhouse-card", "greenhouse-mini-card"]) {
    assert.ok(gh.customElements.get(tag), tag);
    assert.ok(gh.customElements.get(`${tag}-editor`), `${tag}-editor`);
  }
  assert.deepEqual(json(gh.window.customCards.map((c) => c.type)), ["greenhouse-card", "greenhouse-mini-card"]);
});

test("discovery: the area's sensors by device class, the vent and the watering by name, no diagnostic entity", () => {
  const h = makeHass({ now: NOW });
  assert.deepEqual(json(gh.ghDiscover(h, "greenhouse")), {
    temperature: "sensor.gh_temperature",
    humidity: "sensor.gh_humidity",
    soil_moisture: "sensor.gh_soil",
    illuminance: "sensor.gh_light",
    vent: "cover.gh_roof_vent",
    watering: "valve.gh_watering",
  });
  assert.equal(gh.ghDiscover(h, "kitchen").vent, undefined);
  assert.deepEqual(json(cards["greenhouse-card"].getStubConfig(h)), { area: "greenhouse" });
});

test("where a reading stands: in range, a little out, far out", () => {
  const r = [18, 26];
  assert.equal(gh.ghLevel("temperature", 22, r), "ok");
  assert.equal(gh.ghLevel("temperature", 28, r), "warn");
  assert.equal(gh.ghLevel("temperature", 32, r), "high");
  assert.equal(gh.ghLevel("temperature", 12, r), "low");
  assert.equal(gh.ghLevel("humidity", null, [60, 80]), "na");
  assert.deepEqual(json(gh.GH_PROFILES.succulents.soil_moisture), [10, 30]);
});

test("full card: the measures against their ranges, the 24 h curve, the vent and the watering", async () => {
  const hass = makeHass({ now: NOW });
  const card = await make("greenhouse-card", AREA, hass);
  const m = card._items;
  assert.equal(hass.ws[0].type, "recorder/statistics_during_period");
  assert.equal(hass.ws[0].period, "hour");
  assert.equal(m.state, "good");
  assert.equal(m.rows.length, 24);
  const html = card.shadowRoot.innerHTML;
  assert.match(html, /class="banner"/);
  assert.match(html, /<span class="bpt">Good<\/span>/);
  assert.match(html, /<div class="title">Greenhouse<\/div>/);
  assert.match(html, /<div class="subt">Vents 30 % open<\/div>/);
  assert.match(html, /<span class="cv">24.3 °C<\/span>/);
  assert.match(html, /<span class="cv">18.2 klx<\/span>/);
  assert.match(html, /class="crv"/);
  assert.match(html, /Water now/);
  assert.match(html, /Vent 30 %/);
  assert.match(html, /Next watering 18:00/);
});

test("states: too hot, warm, cold, dry soil, offline, nothing found", async () => {
  const at = async (opts, config = AREA) => (await make("greenhouse-card", config, makeHass({ now: NOW, ...opts })))._items.state;
  assert.equal(await at({ temp: "33" }), "too_hot");
  assert.equal(await at({ temp: "28" }), "warm");
  assert.equal(await at({ temp: "12" }), "cold");
  assert.equal(await at({ soil: "20" }), "dry");
  assert.equal(await at({ soil: "20" }, { ...AREA, profile: "succulents" }), "good", "dry is fine for succulents");
  assert.equal(await at({}, { ...AREA, ranges: { temperature: [10, 20] } }), "warm", "own ranges win");
  const off = makeHass({ now: NOW });
  for (const id of Object.keys(off.states)) if (id.startsWith("sensor.gh_")) off.states[id] = { ...off.states[id], state: "unavailable" };
  assert.equal((await make("greenhouse-card", AREA, off))._items.state, "offline");
  assert.equal(await at({}, { area: "nowhere" }), "none");
});

test("the dry soil droops the plants; watering shows its drops and stops on a tap", async () => {
  const dry = await make("greenhouse-card", AREA, makeHass({ now: NOW, soil: "20" }));
  assert.match(dry.shadowRoot.innerHTML, /#9ea64a/);
  const hass = makeHass({ now: NOW, watering: "open" });
  const card = await make("greenhouse-card", AREA, hass);
  assert.match(card.shadowRoot.innerHTML, /class="drop"/);
  assert.match(card.shadowRoot.innerHTML, /Watering…/);
  card._act("water");
  assert.deepEqual(json(hass.calls.at(-1)), ["valve", "close_valve", { entity_id: "valve.gh_watering" }]);
});

test("the buttons call the services of the vent's and the watering's domains", async () => {
  const hass = makeHass({ now: NOW, vent: "0" });
  const card = await make("greenhouse-card", AREA, hass);
  card._act("vent");
  card._act("water");
  assert.deepEqual(json(hass.calls), [
    ["cover", "open_cover", { entity_id: "cover.gh_roof_vent" }],
    ["valve", "open_valve", { entity_id: "valve.gh_watering" }],
  ]);
  hass.states["script.water_greenhouse"] = { entity_id: "script.water_greenhouse", state: "off", attributes: {} };
  const s = await make("greenhouse-card", { ...AREA, watering: "script.water_greenhouse" }, hass);
  assert.match(s.shadowRoot.innerHTML, /Water now/);
  assert.doesNotMatch(s.shadowRoot.innerHTML, /min</);
  s._act("water");
  assert.deepEqual(json(hass.calls.at(-1)), ["script", "turn_on", { entity_id: "script.water_greenhouse" }]);
});

test("a °F sensor is shown in °F and judged against the ranges in °C", async () => {
  const hass = makeHass({ now: NOW });
  const id = Object.keys(hass.states).find((k) => hass.states[k].attributes?.device_class === "temperature");
  hass.states[id] = { ...hass.states[id], state: "75.2", attributes: { ...hass.states[id].attributes, unit_of_measurement: "°F" } };
  const card = await make("greenhouse-card", AREA, hass);
  assert.match(card.shadowRoot.innerHTML, /75\.2 °F/);
  assert.doesNotMatch(card.shadowRoot.innerHTML, /°C/);
  // 75.2 °F is 24 °C: inside the vegetables' range, not "too hot".
  assert.equal(card._collect().state, "good");
});

test("the roof vent opens with the cover's position in the scene", () => {
  const shut = gh.ghScene({ night: false, vent: 0, dry: false, watering: false, animate: false });
  const open = gh.ghScene({ night: false, vent: 1, dry: false, watering: false, animate: false });
  assert.match(shut, /L146 35.4 L146.0 35.4 L124.0 28.4 Z/);
  assert.match(open, /L146 35.4 L150.0 27.0 L128.0 20.0 Z/);
  assert.match(gh.ghScene({ night: true, vent: 0 }), /opacity=".42"/);
});

test("the readings open their sensor's details", async () => {
  const card = await make("greenhouse-card", AREA);
  const events = [];
  card.dispatchEvent = (e) => events.push(e.detail?.entityId);
  const buttons = [{ dataset: { id: "sensor.gh_soil" }, addEventListener(_t, fn) { this.fn = fn; } }];
  card.shadowRoot.querySelectorAll = (s) => (s === "[data-id]" ? buttons : []);
  card._bindAfter(card.shadowRoot);
  buttons[0].fn();
  assert.deepEqual(events, ["sensor.gh_soil"]);
});

test("no history yet: a hint in place of the curve; the curve can be hidden", async () => {
  const none = await make("greenhouse-card", AREA, makeHass({ now: NOW, ws: false }));
  assert.match(none.shadowRoot.innerHTML, /Not enough history yet/);
  const hidden = await make("greenhouse-card", { ...AREA, show_history: false });
  assert.doesNotMatch(hidden.shadowRoot.innerHTML, /class="crv"/);
});

test("mini card: the chips, and the zoom to the full card", async () => {
  const card = await make("greenhouse-mini-card", AREA);
  const html = card.shadowRoot.innerHTML;
  assert.match(html, /<ha-card class="lvl-good bn">/);
  assert.match(html, /24.3 °C/);
  assert.match(html, /68 %/);
  assert.match(html, /42 %/);
  card._zoomed = true;
  card._sig = null;
  card._render();
  assert.match(card.shadowRoot.innerHTML, /class="crv"/);
});

test("mini card: illustration false is plain collapsed and zoomed", async () => {
  const card = await make("greenhouse-mini-card", { ...AREA, illustration: false });
  const html = card.shadowRoot.innerHTML;
  assert.doesNotMatch(html, /class="banner/);
  assert.match(html, /<div class="mini">/);
  assert.match(html, /<span class="st" title="Good">/);
  card._zoomed = true;
  card._sig = null;
  card._render();
  assert.doesNotMatch(card.shadowRoot.innerHTML, /class="banner/);
  assert.match(card.shadowRoot.innerHTML, /class="crv"/);
});

test("the dark theme darkens the scene", async () => {
  const card = await make("greenhouse-card", AREA, makeHass({ now: NOW, themes: { darkMode: true } }));
  assert.match(card.shadowRoot.innerHTML, /<ha-card class="lvl-good dk">/);
  assert.match(card.shadowRoot.innerHTML, /class="banner night"/);
  const day = await make("greenhouse-card", { ...AREA, illustration_theme: "day" }, makeHass({ now: NOW, themes: { darkMode: true } }));
  assert.match(day.shadowRoot.innerHTML, /class="banner"/);
});

test("translations: every language has every English key", () => {
  const en = Object.keys(gh.GH_I18N.en);
  for (const [lang, table] of Object.entries(gh.GH_I18N)) assert.deepEqual(en.filter((k) => !(k in table)), [], lang);
  assert.equal(Object.keys(gh.GH_I18N).length, 22);
});

test("the editor sets its schema and labels again once the language's translations are in", () => {
  // Until its file has loaded, a language is an empty table reading the English texts (scripts/i18n-split.mjs).
  const tables = [gh.GH_I18N, gh.RC_I18N];
  const saved = tables.map((t) => ({ ...t.fr }));
  const label = (lang) => tables[0][lang].ed_language ?? tables[1][lang].ed_language;
  const fr = saved[0].ed_language ?? saved[1].ed_language;
  for (const t of tables) {
    for (const k of Object.keys(t.fr)) delete t.fr[k];
    Object.setPrototypeOf(t.fr, t.en);
  }
  try {
    const ed = new (gh.customElements.get("greenhouse-card-editor"))();
    const config = { type: "custom:greenhouse-card", language: "fr" };
    ed.setConfig(config);
    ed.hass = makeHass({ now: NOW });
    const form = ed.children[0];
    const [schema, computeLabel] = [form.schema, form.computeLabel];
    assert.equal(computeLabel({ name: "language" }), label("en"));
    tables.forEach((t, i) => {
      Object.assign(t.fr, saved[i]);
    });
    ed.setConfig(config);
    assert.notEqual(form.schema, schema);
    assert.notEqual(fr, label("en"));
    assert.equal(form.computeLabel({ name: "language" }), fr);
    const again = form.schema;
    ed.setConfig(config);
    assert.equal(form.schema, again);
  } finally {
    tables.forEach((t, i) => {
      Object.setPrototypeOf(t.fr, Object.prototype);
      Object.assign(t.fr, saved[i]);
    });
  }
});

test("charter: no filled button, outlined at rest, a tint of 8 % at most on hover, 10 px boxes", async () => {
  const card = await make("greenhouse-card", AREA);
  const css = card.shadowRoot.innerHTML;
  const rule = (sel) => css.match(new RegExp(`(?:^|[}\\s])${sel.replace(/[.()]/g, "\\$&")} \\{([^}]*)\\}`))?.[1] ?? "";
  assert.match(rule(".act"), /box-shadow: inset 0 0 0 1px color-mix\(in srgb, var\(--primary-text-color\) 18%, transparent\)/);
  assert.doesNotMatch(rule(".act"), /background:/);
  assert.match(rule(".act:hover"), /8%/);
  assert.match(rule(".box"), /border-radius: 10px/);
});

test("the editor writes only what differs from the defaults", () => {
  const ed = new (gh.customElements.get("greenhouse-card-editor"))();
  ed.setConfig({ type: "custom:greenhouse-card" });
  ed.hass = makeHass({ now: NOW });
  const form = ed.children[0];
  const names = form.schema.flatMap((s) => (s.schema ? s.schema.map((x) => x.name) : [s.name]));
  for (const n of ["area", "profile", "temperature", "humidity", "soil_moisture", "illuminance", "vent", "watering", "next_watering", "show_history", "language"]) assert.ok(names.includes(n), n);
  let out;
  ed.dispatchEvent = (e) => (out = e.detail.config);
  form.listeners["value-changed"]({ detail: { value: { type: "custom:greenhouse-card", profile: "vegetables", show_history: true, area: "greenhouse" } } });
  assert.deepEqual(json(out), { type: "custom:greenhouse-card", area: "greenhouse" });
});
