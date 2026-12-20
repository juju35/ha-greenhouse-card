// ── Greenhouse ───────────────────────────────────────────────────────────────
// The measures, the crop profiles, the discovery of the entities, the banner's scene and the status pill's place.
// The badge's icon of each state (its colour is the stylesheet's).
export const GH_ICONS = { good: "mdi:greenhouse", warm: "mdi:thermometer-high", too_hot: "mdi:thermometer-alert", cold: "mdi:snowflake-thermometer", dry: "mdi:water-alert", offline: "mdi:greenhouse", none: "mdi:greenhouse" };
// The measures, in the order they are shown.
export const GH_MEASURES = ["temperature", "humidity", "soil_moisture", "illuminance"];
// The ideal range of each measure, per crop profile (°C, %, %, lx).
export const GH_PROFILES = {
  vegetables: { temperature: [18, 26], humidity: [60, 80], soil_moisture: [35, 60], illuminance: [10000, 40000] },
  seedlings: { temperature: [18, 24], humidity: [70, 90], soil_moisture: [50, 70], illuminance: [5000, 25000] },
  tropical: { temperature: [22, 30], humidity: [70, 90], soil_moisture: [45, 70], illuminance: [8000, 30000] },
  succulents: { temperature: [15, 30], humidity: [30, 50], soil_moisture: [10, 30], illuminance: [20000, 60000] },
};
// The scale of each measure's track.
export const GH_SCALE = { temperature: [0, 40], humidity: [0, 100], soil_moisture: [0, 100], illuminance: [0, 60000] };
// What a measure is found by, in an area: its sensor's device class.
export const GH_CLASSES = { temperature: "temperature", humidity: "humidity", soil_moisture: "moisture", illuminance: "illuminance" };
// One loop of the watering drops (s).
export const GH_LOOP = 1.2;
// The temperature's history is fetched again every hour.
export const GH_REFRESH = 60 * 60 * 1000;

export const ghNum = (st) => {
  if (!st || ["unavailable", "unknown", ""].includes(st.state)) return null;
  const v = Number(st.state);
  return Number.isFinite(v) ? v : null;
};

// The area of an entity: its own, else its device's.
export const ghAreaOf = (hass, id) => {
  const e = hass.entities?.[id];
  return e?.area_id || hass.devices?.[e?.device_id]?.area_id || null;
};

// The greenhouse's entities found by themselves: in `area` by domain and device class (a vent and a watering by their
// name), else the entities whose id or name says greenhouse.
export const ghDiscover = (hass, area) => {
  const ids = Object.keys(hass.states || {}).filter((id) => {
    if (hass.entities?.[id]?.hidden || hass.entities?.[id]?.entity_category) return false;
    if (area) return ghAreaOf(hass, id) === area;
    return /greenhouse|serre|gewächshaus|invernadero|serra/i.test(`${id} ${hass.states[id].attributes?.friendly_name || ""}`);
  });
  const label = (id) => `${id} ${hass.states[id].attributes?.friendly_name || ""}`;
  const out = {};
  for (const m of GH_MEASURES) out[m] = ids.find((id) => id.startsWith("sensor.") && hass.states[id].attributes?.device_class === GH_CLASSES[m]);
  out.vent = ids.find((id) => /^(cover|fan|switch|valve)\./.test(id) && /vent|window|roof|ouvrant|fen[eê]tre|lucarne|aera/i.test(label(id)));
  out.watering = ids.find((id) => /^(switch|valve|script)\./.test(id) && /water|arros|irrig|sprinkl|pump|pompe|goutte|drip/i.test(label(id)));
  return out;
};

// The Intl formats, made once per language and options (a render formats many numbers).
export const ghIntlCache = new Map();
export const ghIntl = (Kind, lang, opts) => {
  const key = `${Kind.name}|${lang}|${JSON.stringify(opts)}`;
  if (!ghIntlCache.has(key)) ghIntlCache.set(key, new Kind(lang, opts));
  return ghIntlCache.get(key);
};

// Where a reading stands against its range: ok, a little out (warn) or far out (high / low).
// A temperature sensor in °F (its unit of measurement).
export const ghFahrenheit = (st) => /°?\s*F$/i.test(String(st?.attributes?.unit_of_measurement ?? "").trim());

export const ghLevel = (m, v, [a, b]) => {
  if (v == null) return "na";
  if (v >= a && v <= b) return "ok";
  const far = m === "temperature" ? 5 : (b - a) * 0.5;
  if (v > b) return v > b + far ? "high" : "warn";
  return v < a - far ? "low" : "warn";
};

// ── Banner ───────────────────────────────────────────────────────────────────
// The scene: 230 × 80, drawn to the banner's right edge. A tree, a gable greenhouse in aluminium and glass (light
// reflections), its roof vent opened to the vent's position, benches with pots and tomato plants inside (drooping and
// yellowed when the soil is dry), a thermometer on the post and a water butt. While watering, drops fall from the pipe
// under the ridge. By night (the dark theme) the scene is dimmed.
export const ghLeaves = (x, top, n, dry) =>
  Array.from({ length: n }, (_, k) => {
    const side = k % 2 ? 1 : -1;
    const y = top + 4 + k * 6;
    const rot = dry ? side * 55 : side * 20;
    const fill = dry ? (k % 2 ? "#b5b85a" : "#9ea64a") : k % 2 ? "#5aa05a" : "#4c8f4c";
    return `<ellipse cx="${x + 3 * side}" cy="${y}" rx="4" ry="2.2" fill="${fill}" transform="rotate(${rot} ${x} ${y})"/>`;
  }).join("");

export const ghScene = ({ night, vent, dry, watering, animate }) => {
  const o = Math.min(1, Math.max(0, vent ?? 0));
  const plants = [
    [52, 22],
    [74, 30],
    [96, 34],
    [140, 32],
    [162, 26],
  ]
    .map(([x, h]) => {
      const fruit = h > 28 && !dry ? `<circle cx="${x + 3}" cy="${80 - h + 14}" r="2.2" fill="#d6463e"/><circle cx="${x - 2}" cy="${80 - h + 20}" r="2" fill="#e9653e"/><circle cx="${x + 2}" cy="${80 - h + 25}" r="1.8" fill="#9bc15a"/>` : "";
      return `<path d="M${x} 74 V${74 - h}" stroke="#8a6a46" stroke-width="1"/>${ghLeaves(x, 74 - h, Math.floor(h / 6), dry)}${fruit}`;
    })
    .join("");
  const pots = [58, 66, 146, 154, 166].map((x) => `<path d="M${x - 3} 66 H${x + 3} L${x + 2.2} 70 H${x - 2.2} Z" fill="#c4703e"/><circle cx="${x}" cy="64.5" r="2.6" fill="${dry ? "#a8ad55" : "#6fb36a"}"/>`).join("");
  const ribs = [58, 76, 94, 126, 144, 162].map((x) => `<line x1="${x}" y1="80" x2="${x}" y2="${(x <= 110 ? 46 - ((x - 40) * 22) / 70 : 24 + ((x - 110) * 22) / 70).toFixed(1)}"/>`).join("");
  // The roof vent: hinged at its high edge, opened outwards by `o`.
  const [ax, ay, bx, by] = [124, 28.4, 146, 35.4];
  const [vx, vy] = [4 * o, -8.4 * o];
  const flap = `<path d="M${ax} ${ay} L${bx} ${by} L${(bx + vx).toFixed(1)} ${(by + vy).toFixed(1)} L${(ax + vx).toFixed(1)} ${(ay + vy).toFixed(1)} Z" fill="#e3f3f4" stroke="#9fb7bb" stroke-width="1.2"/>${o > 0.05 ? `<path d="M136 32 L${(136 + vx * 1.2).toFixed(1)} ${(32 + vy * 0.7).toFixed(1)}" stroke="#7b8794" stroke-width="1"/>` : ""}`;
  const drops = watering
    ? `<path d="M46 46 H174" stroke="#7b8794" stroke-width="1.2"/>${[54, 70, 90, 136, 152, 168]
        .map((x, i) => {
          const fall = animate ? `<animateTransform attributeName="transform" type="translate" values="0 0;0 16" dur="${GH_LOOP}s" begin="${((i * GH_LOOP) / 6).toFixed(2)}s" repeatCount="indefinite"/><animate attributeName="opacity" values="1;1;0" dur="${GH_LOOP}s" begin="${((i * GH_LOOP) / 6).toFixed(2)}s" repeatCount="indefinite"/>` : "";
          return `<path class="drop" d="M${x} 48 q1.6 2.6 0 3.6 q-1.6 -1 0 -3.6 Z" fill="#4f9bd6">${fall}</path>`;
        })
        .join("")}`
    : "";
  const base = `
    <g transform="translate(8 80) scale(.8)"><path d="M-2 0 L-1.5 -20 Q0 -24 1.5 -20 L2 0 Z" fill="#7a5a3c"/><circle cx="-7" cy="-24" r="8" fill="#6aa258"/><circle cx="6" cy="-26" r="8.5" fill="#79b265"/><circle cx="0" cy="-33" r="9" fill="#86bd70"/><circle cx="-3" cy="-36" r="4" fill="#9bcb84" opacity=".8"/></g>
    <g fill="#c9c2b3"><ellipse cx="108" cy="80" rx="4" ry="1.3"/><ellipse cx="118" cy="80" rx="4" ry="1.3"/></g>
    ${plants}
    <rect x="44" y="70" width="44" height="2" fill="#a57a4a"/><rect x="132" y="70" width="44" height="2" fill="#a57a4a"/>
    <path d="M47 72 V80 M85 72 V80 M135 72 V80 M173 72 V80" stroke="#8d6a3a" stroke-width="1.2"/>
    ${pots}${drops}
    <path d="M40 80 V46 L110 24 L180 46 V80 Z" fill="#dff1f2" fill-opacity=".72"/>
    <path d="M40 80 V46 L110 24 L180 46 V80" fill="none" stroke="#9fb7bb" stroke-width="2"/>
    <g stroke="#a9c0c3" stroke-width="1.1">${ribs}</g>
    <path d="M110 24 V80 M40 60 H180 M40 46 H180" stroke="#a9c0c3" stroke-width="1"/>
    <g stroke="#fff" stroke-width="1.6" opacity=".55"><path d="M44 78 L54 62"/><path d="M80 78 L90 62"/><path d="M148 78 L158 62"/></g>
    <rect x="100" y="56" width="20" height="24" fill="#dcefef" fill-opacity=".6" stroke="#9fb7bb" stroke-width="1.2"/><circle cx="117" cy="68" r=".9" fill="#7b8794"/>
    ${flap}
    <rect x="176" y="52" width="3" height="10" rx="1.5" fill="#fff" stroke="#9aa3ad" stroke-width=".6"/><rect x="177" y="56" width="1" height="5" fill="#d6463e"/>
    <rect x="194" y="58" width="18" height="22" rx="3" fill="#3a8452"/><rect x="193" y="57" width="20" height="2.6" rx="1.2" fill="#2a5e3b"/>
    <path d="M194 66 H212 M194 73 H212" stroke="#2a5e3b" stroke-width=".8"/><path d="M200 77 h-4 v2" stroke="#9aa3ad" stroke-width="1.4" fill="none"/>`;
  return `${base}${night ? '<rect width="230" height="80" fill="#0b1426" opacity=".42"/>' : ""}`;
};

// The sky behind the whole banner: two rows of hills.
export const ghHills = (night) =>
  `<path d="M0 58 Q40 48 90 54 T190 50 T290 53 T380 48 V80 H0 Z" fill="${night ? "#1f3346" : "#cfe1c4"}"/><path d="M0 66 Q60 58 130 63 T260 61 T380 62 V80 H0 Z" fill="${night ? "#1a2c3c" : "#b9d6a8"}"/>`;

// The status pill's place, decided by measurement after each render and each new width (the same rule on every
// card): on the title row, right after the title, only when the whole title and the pill's whole label fit there;
// otherwise on its own line under the subtitle (clamped to one line). When the label is still cut there, or the text
// block leaves the banner or runs over its ground strip, the pill keeps its dot alone, on the title row (its label
// stays in title and aria-label). A card of 200 px or less shows the dot alone anyway (CSS), beside the title.
// A text's whole width (px, fractional), cut or not: its text measured by a range, which neither the ellipsis nor the
// box clips — scrollWidth and clientWidth are whole pixels, so a text cut by less than one went unseen.
export const ghTextWidth = (el) => {
  let w = 0;
  try {
    const range = el.ownerDocument.createRange();
    range.selectNodeContents(el);
    w = range.getBoundingClientRect().width;
  } catch {
    // No range (an old engine): the box's measures below.
  }
  return Math.max(w, el.scrollWidth > el.clientWidth ? el.scrollWidth : el.getBoundingClientRect().width);
};
export const ghPlacePill = (head, row, ground) => {
  if (!head) return;
  head.removeAttribute("data-wrap");
  head.removeAttribute("data-dot");
  const pill = row.querySelector(":scope > .bpill, :scope > .pill");
  const text = pill?.querySelector(".bpt, .pt");
  if (!text?.getBoundingClientRect || text.getBoundingClientRect().width <= 1) return;
  const name = row.querySelector(".title");
  const gap = parseFloat(getComputedStyle(row).columnGap) || 0;
  const title = name ? ghTextWidth(name) + gap : 0;
  if (title + pill.getBoundingClientRect().width <= row.getBoundingClientRect().width + 0.05) return;
  head.setAttribute("data-wrap", "");
  const box = row.parentElement.getBoundingClientRect();
  const frame = head.getBoundingClientRect();
  const out = ground && (box.bottom > ground.getBoundingClientRect().top + 0.5 || box.top < frame.top - 0.5);
  if (ghTextWidth(text) > text.getBoundingClientRect().width + 0.05 || out) {
    head.removeAttribute("data-wrap");
    head.setAttribute("data-dot", "");
  }
};
