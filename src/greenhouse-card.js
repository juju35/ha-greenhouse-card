/**
 * greenhouse-card / greenhouse-mini-card: a greenhouse, illustrated. Temperature, humidity, soil moisture and light
 * against the ideal range of the crops grown, the last 24 hours of temperature, the roof vent and the watering.
 * https://github.com/juju35/ha-greenhouse-card
 */

// ── Card ─────────────────────────────────────────────────────────────────────
class GreenhouseCard extends RcCard {
  static tag = "greenhouse-card";
  static i18n = GH_I18N;
  static defaults = { profile: "vegetables", illustration: true, illustration_theme: "auto", show_subtitle: true, show_history: true, animations: true };

  // The greenhouse of the home: its sensors found by name, else the first area with a temperature sensor.
  static getStubConfig(hass) {
    if (!hass) return {};
    const found = ghDiscover(hass, null);
    if (found.temperature) return {};
    const area = Object.keys(hass.areas || {}).find((a) => ghDiscover(hass, a).temperature);
    return area ? { area } : {};
  }

  getCardSize() {
    return 6;
  }

  connectedCallback() {
    super.connectedCallback?.();
    this._timer ??= setInterval(() => this._fetch(), GH_REFRESH);
    // A new width: the status pill is fitted again (in the next frame, and only for a new width).
    if (typeof ResizeObserver !== "function") return;
    this._resize ??= new ResizeObserver((entries) => {
      const w = entries.at(-1).contentRect.width;
      if (w === this._fitWidth) return;
      this._fitWidth = w;
      cancelAnimationFrame(this._fitFrame);
      this._fitFrame = requestAnimationFrame(() => this._fitPill());
    });
    this._resize.observe(this);
  }

  disconnectedCallback() {
    super.disconnectedCallback?.();
    clearInterval(this._timer);
    this._timer = undefined;
    this._resize?.disconnect();
    this._fitWidth = undefined;
    if (this._fitFrame) cancelAnimationFrame(this._fitFrame);
  }

  // Each role's entity: the configured one, else the one found in `area` (or by name), found again only when the
  // registry or the area changes.
  _roles() {
    const c = this._config;
    const found = rcMemo((this._memo ||= {}), "found", [this._hass.entities, this._hass.devices, c.area], () => ghDiscover(this._hass, c.area || null));
    const out = {};
    for (const r of [...GH_MEASURES, "vent", "watering"]) out[r] = c[r] || found[r] || null;
    out.next_watering = c.next_watering || null;
    return out;
  }

  // The temperature's hourly means over the last 24 hours, from the recorder.
  async _fetch() {
    const h = this._hass;
    const id = this._roles?.().temperature;
    if (!h?.callWS || !id || this._busy) return;
    this._busy = true;
    const now = Date.now();
    const hour = new Date(now);
    hour.setMinutes(0, 0, 0);
    try {
      const r = await h
        .callWS({ type: "recorder/statistics_during_period", start_time: new Date(hour.getTime() - 24 * 3.6e6).toISOString(), end_time: new Date(now).toISOString(), statistic_ids: [id], period: "hour", types: ["mean"] })
        .catch(() => null);
      const rows = (r?.[id] || []).map((x) => ({ start: typeof x.start === "number" ? x.start : new Date(x.start).getTime(), mean: Number(x.mean) })).filter((x) => Number.isFinite(x.mean));
      this._ws = { id, rows, hour: hour.getTime() };
    } finally {
      this._busy = false;
    }
    this._sig = null;
    this._render();
  }

  _fmt(v, digits) {
    try {
      return ghIntl(Intl.NumberFormat, this._lang(), { minimumFractionDigits: digits, maximumFractionDigits: digits }).format(v);
    } catch {
      return v.toFixed(digits);
    }
  }

  _time(t) {
    try {
      // Home Assistant's time format: 12 or 24 hours, else the language's (24 hours where it has no say).
      const tf = this._hass.locale?.time_format;
      const cycle = tf === "12" ? { hour12: true } : tf === "language" ? {} : { hourCycle: "h23" };
      return ghIntl(Intl.DateTimeFormat, this._lang(), { hour: "2-digit", minute: "2-digit", ...cycle, timeZone: rcZone(this._hass) }).format(new Date(t));
    } catch {
      return new Date(t).toTimeString().slice(0, 5);
    }
  }

  // A temperature (kept in °C inside the card) in the sensor's unit: °C, or °F for a °F sensor.
  _deg(v) {
    return this._fahr ? `${this._fmt((v * 9) / 5 + 32, 1)} °F` : `${this._fmt(v, 1)} °C`;
  }

  // A reading with its unit: the temperature in the sensor's unit with a decimal, % whole, light in klx from 1000 lx.
  _value(m, v) {
    if (v == null) return "—";
    if (m === "temperature") return this._deg(v);
    if (m === "illuminance") return v >= 1000 ? `${this._fmt(v / 1000, 1)} klx` : `${this._fmt(v, 0)} lx`;
    return `${this._fmt(v, 0)} %`;
  }

  // The ideal range of a measure: `ranges` in YAML, else the profile's.
  _range(m) {
    const c = this._config;
    const own = c.ranges?.[m];
    // A temperature range in YAML is in the sensor's unit (°F for a °F sensor), kept in °C inside the card.
    if (Array.isArray(own) && own.length === 2 && own.every((x) => Number.isFinite(Number(x)))) return own.map((x) => (m === "temperature" && this._fahr ? ((Number(x) - 32) * 5) / 9 : Number(x)));
    return (GH_PROFILES[c.profile] || GH_PROFILES.vegetables)[m];
  }

  // The vent: open or closed, and its position (0–1) when it has one.
  _vent(id) {
    const st = id ? this._hass.states[id] : undefined;
    if (!st || ["unavailable", "unknown"].includes(st.state)) return null;
    const pos = Number(st.attributes?.current_position);
    const open = ["open", "opening", "on"].includes(st.state) || (Number.isFinite(pos) && pos > 0);
    return { id, open, pos: Number.isFinite(pos) ? pos / 100 : open ? 1 : 0, pct: Number.isFinite(pos) ? pos : null, domain: id.split(".")[0] };
  }

  // The next watering's time: a timestamp sensor or an input_datetime.
  _next(id) {
    const st = id ? this._hass.states[id] : undefined;
    if (!st || ["unavailable", "unknown", ""].includes(st.state)) return null;
    const ts = st.attributes?.timestamp != null ? Number(st.attributes.timestamp) * 1000 : new Date(String(st.state).replace(" ", "T")).getTime();
    return Number.isFinite(ts) ? ts : null;
  }

  // The readings, each against its range, the overall state, the vent and the watering.
  _collect() {
    const h = this._hass;
    const c = this._config;
    const roles = this._roles();
    const now = Date.now();
    const ws = this._ws;
    const hour = new Date(now);
    hour.setMinutes(0, 0, 0);
    // Fetched at first, every GH_REFRESH, and for a new hour or a new sensor.
    if (roles.temperature && h.callWS && !this._busy && (!ws || ws.id !== roles.temperature || ws.hour !== hour.getTime())) this._fetch();
    // A °F sensor: its readings and history in °C for the ranges (which are in °C), shown again in °F.
    this._fahr = ghFahrenheit(h.states[roles.temperature]);
    const measures = GH_MEASURES.filter((m) => roles[m]).map((m) => {
      const raw = ghNum(h.states[roles[m]]);
      const v = m === "temperature" && this._fahr && raw != null ? ((raw - 32) * 5) / 9 : raw;
      const range = this._range(m);
      return { m, id: roles[m], v, range, level: ghLevel(m, v, range) };
    });
    const get = (m) => measures.find((x) => x.m === m);
    const t = get("temperature");
    const soil = get("soil_moisture");
    const vent = this._vent(roles.vent);
    const wst = roles.watering ? h.states[roles.watering] : undefined;
    const watering = wst ? { id: roles.watering, on: ["on", "open", "opening"].includes(wst.state), domain: roles.watering.split(".")[0] } : null;
    let state;
    if (!measures.length && !vent && !watering) state = "none";
    else if (!measures.some((x) => x.v != null)) state = "offline";
    else if (t?.level === "high") state = "too_hot";
    else if (t && t.v != null && t.v < t.range[0]) state = "cold";
    else if (t && t.v != null && t.v > t.range[1]) state = "warm";
    else if (soil && soil.v != null && soil.v < soil.range[0]) state = "dry";
    else state = "good";
    return {
      none: state === "none",
      state,
      name: c.title || this._t("title"),
      measures,
      vent,
      watering,
      next: this._next(roles.next_watering),
      dry: !!(soil && soil.v != null && soil.v < soil.range[0]),
      rows: ws && ws.id === roles.temperature ? (this._fahr ? ws.rows.map((r) => ({ ...r, mean: ((r.mean - 32) * 5) / 9 })) : ws.rows) : [],
      now,
    };
  }

  _dark() {
    return !!this._hass.themes?.darkMode;
  }

  // The banner's night: forced by `illustration_theme`, else Home Assistant's dark theme alone.
  _night() {
    const theme = this._config.illustration_theme;
    if (theme === "night" || theme === "day") return theme === "night";
    return this._dark();
  }

  _animate() {
    if (this._config.animations === false) return false;
    try {
      return !window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;
    } catch {
      return true;
    }
  }

  // The illustrated header: the badge (the state's icon, in the state's colour), the title and `sub` on the sky at the
  // left, the greenhouse at the right, a 10 px strip of grass edge to edge.
  _banner(m, sub, pill = "") {
    const c = this._config;
    const nav = c.navigation_path;
    const night = this._night();
    const scene = ghScene({ night, vent: m.vent?.pos, dry: m.dry, watering: m.watering?.on, animate: this._animate() });
    const chip = pill ? `<span class="bpill" title="${rcEsc(pill)}" aria-label="${rcEsc(pill)}"><span class="bdot"></span><span class="bpt">${rcEsc(pill)}</span></span>` : "";
    return `
      <div class="banner${night ? " night" : ""}">
        <svg class="hills" viewBox="0 0 380 80" preserveAspectRatio="none" aria-hidden="true">${ghHills(night)}</svg>
        <div class="head${nav ? " nav" : ""}"${nav ? ' role="link" tabindex="0"' : ""}>
          <div class="badge"><ha-icon icon="${GH_ICONS[m.state]}"></ha-icon></div>
          <div class="tt"><div class="trow"><div class="title">${rcEsc(m.name)}</div>${chip}</div>${sub}</div>
        </div>
        <svg class="room" viewBox="0 0 230 80" preserveAspectRatio="xMaxYMax slice" aria-hidden="true">${scene}</svg>
        <div class="ground"></div>
      </div>`;
  }

  // A pill on a line of its own leaves it for a moment to be measured: the card keeps the height it had before the
  // drawing meanwhile, or a page scrolled to its end would move up.
  _fitPill() {
    const { style } = this;
    if (style) style.minHeight = `${this._fitHeight || 0}px`;
    // The mini card's zoom button takes its room on the title's row: there before the pill is measured.
    this._addZoom?.();
    this._measurePill();
    if (!style) return;
    style.minHeight = "";
    this._fitHeight = this.offsetHeight;
  }

  // The status pill's place, on the banner and on the classic header (see ghPlacePill).
  _measurePill() {
    for (const row of this.shadowRoot?.querySelectorAll?.(".trow") || []) {
      const banner = row.closest(".banner");
      ghPlacePill(banner || row.closest(".head"), row, banner?.querySelector(".ground"));
    }
  }

  // "Vents 30 % open", "Vents open", "Vents closed"; without a vent, the temperature.
  _sub(m) {
    if (m.none || m.state === "offline") return "";
    if (m.vent) {
      if (!m.vent.open) return this._t("vents_closed");
      return m.vent.pct != null ? this._t("vents_pct", { p: `${this._fmt(m.vent.pct, 0)} %` }) : this._t("vents_open");
    }
    const t = m.measures.find((x) => x.m === "temperature");
    return t ? this._value("temperature", t.v) : "";
  }

  // Each measure on its track: the ideal range in green, the reading as a marker in the colour of where it stands.
  _conditions(m) {
    if (!m.measures.length) return "";
    const rows = m.measures
      .map((x) => {
        const [lo, hi] = GH_SCALE[x.m];
        const top = Math.max(hi, x.range[1] * 1.25);
        const pos = (v) => Math.min(100, Math.max(0, ((v - lo) / (top - lo)) * 100));
        const lvl = x.level === "low" && x.m !== "temperature" ? "warn" : x.level;
        const marker = x.v == null ? "" : `<span class="mk" style="left:${pos(x.v).toFixed(1)}%"></span>`;
        return `<button class="cr l-${lvl}" data-id="${rcEsc(x.id)}"><span class="cl">${rcEsc(this._t(`m_${x.m}`))}</span><span class="cv">${rcEsc(this._value(x.m, x.v))}</span><span class="tr"><span class="iz" style="left:${pos(x.range[0]).toFixed(1)}%;width:${(pos(x.range[1]) - pos(x.range[0])).toFixed(1)}%"></span>${marker}</span></button>`;
      })
      .join("");
    return `<div class="box"><div class="rh"><span>${rcEsc(this._t("conditions"))}</span><span>${rcEsc(this._t("ideal_hint"))}</span></div>${rows}</div>`;
  }

  // The last 24 hours of temperature: the line and the area under it.
  _history(m) {
    if (this._config.show_history === false || !m.measures.some((x) => x.m === "temperature")) return "";
    if (m.rows.length < 3) return `<div class="box hint">${rcEsc(this._t("no_history"))}</div>`;
    const vals = m.rows.map((r) => r.mean);
    const [min, max] = [Math.min(...vals), Math.max(...vals)];
    const [w, hgt] = [300, 56];
    const pts = vals.map((v, i) => `${((i / (vals.length - 1)) * w).toFixed(1)},${(hgt - 4 - ((v - min) / (max - min || 1)) * (hgt - 12)).toFixed(1)}`).join(" ");
    return `<div class="box hs"><div class="rh"><span>${rcEsc(this._t("temp_24h"))}</span><span>${rcEsc(`${this._deg(min).replace(/ °[CF]$/, "")} – ${this._deg(max)}`)}</span></div>
      <svg class="crv" viewBox="0 0 ${w} ${hgt}" preserveAspectRatio="none" aria-hidden="true"><polygon points="0,${hgt} ${pts} ${w},${hgt}"/><polyline points="${pts}"/></svg>
      <div class="ax"><span>${rcEsc(this._time(m.rows[0].start))}</span><span>${rcEsc(this._t("now"))}</span></div></div>`;
  }

  // Water now (or Watering… to stop it) and the vent's button; the next watering on the right.
  _actions(m) {
    const out = [];
    if (m.watering) {
      const label = this._t(m.watering.on ? "watering" : "water_now");
      out.push(`<button class="act${m.watering.on ? " on w" : ""}" data-k="water"><ha-icon icon="mdi:watering-can"></ha-icon><span>${rcEsc(label)}</span></button>`);
    }
    if (m.vent) {
      const label = m.vent.open && m.vent.pct != null ? this._t("vent_pct", { p: `${this._fmt(m.vent.pct, 0)} %` }) : this._t("vent");
      out.push(`<button class="act${m.vent.open ? " on v" : ""}" data-k="vent"><ha-icon icon="mdi:window-open-variant"></ha-icon><span>${rcEsc(label)}</span></button>`);
    }
    if (m.next) out.push(`<span class="nx">${rcEsc(this._t("next_watering", { t: this._time(m.next) }))}</span>`);
    return out.length ? `<div class="acts">${out.join("")}</div>` : "";
  }

  _draw(m) {
    const c = this._config;
    const status = this._t(`st_${m.state === "none" ? "offline" : m.state}`);
    const parts = [m.state, m.measures.map((x) => [x.id, x.v, x.range]), m.vent, m.watering, m.next, m.rows, this._night(), this._dark()];
    if (!this._changed(parts)) return;
    const sub = this._sub(m);
    const subHtml = c.show_subtitle !== false && sub ? `<div class="subt">${rcEsc(sub)}</div>` : "";
    const head =
      c.illustration !== false
        ? this._banner(m, subHtml, m.none ? "" : status)
        : `<div class="head${c.navigation_path ? " nav" : ""}"${c.navigation_path ? ' role="link" tabindex="0"' : ""}>
            <div class="badge"><ha-icon icon="${GH_ICONS[m.state]}"></ha-icon></div>
            <div class="tt"><div class="trow"><div class="title">${rcEsc(m.name)}</div>${m.none ? "" : `<span class="pill" title="${rcEsc(status)}" aria-label="${rcEsc(status)}"><span class="pt">${rcEsc(status)}</span></span>`}</div>${subHtml}</div>
          </div>`;
    const dk = this._dark() ? " dk" : "";
    if (m.none || m.state === "offline") {
      if (this._paint(m.state, `${head}<div class="box hint">${rcEsc(this._t(m.none ? "no_entities" : "st_offline"))}</div>`, "", dk)) this._fitPill();
      return;
    }
    if (this._paint(m.state, head + this._conditions(m) + this._history(m) + this._actions(m), "", dk)) this._fitPill();
  }

  // The vent opened or closed, the watering started or stopped, with the service of its domain.
  _act(key) {
    const m = this._items;
    if (key === "water" && m.watering) {
      const { id, on, domain } = m.watering;
      if (domain === "script") rcCall(this._hass, "script", on ? "turn_off" : "turn_on", { entity_id: id });
      else if (domain === "valve") rcCall(this._hass, "valve", on ? "close_valve" : "open_valve", { entity_id: id });
      else rcCall(this._hass, "homeassistant", on ? "turn_off" : "turn_on", { entity_id: id });
    } else if (key === "vent" && m.vent) {
      const { id, open, domain } = m.vent;
      if (domain === "cover") rcCall(this._hass, "cover", open ? "close_cover" : "open_cover", { entity_id: id });
      else if (domain === "valve") rcCall(this._hass, "valve", open ? "close_valve" : "open_valve", { entity_id: id });
      else rcCall(this._hass, "homeassistant", open ? "turn_off" : "turn_on", { entity_id: id });
    }
  }

  _bindAfter(root) {
    for (const b of root.querySelectorAll("[data-id]") || []) b.addEventListener("click", () => rcMoreInfo(this, b.dataset.id));
    for (const b of root.querySelectorAll(".act[data-k]") || []) b.addEventListener("click", () => this._act(b.dataset.k));
  }

  static styles = `
    ha-card.lvl-good { --c: #2f9e44; }
    ha-card.lvl-warm, ha-card.lvl-dry { --c: #e8590c; }
    ha-card.lvl-too_hot { --c: var(--rc-alert); }
    ha-card.lvl-cold { --c: #1098ad; }
    ha-card.lvl-offline, ha-card.lvl-none { --c: var(--rc-idle); }
    .tt { flex: 1 1 0; min-width: 5ch; display: flex; flex-direction: column; }
    .tt .title { flex: none; }
    .subt { font-size: 12px; color: var(--secondary-text-color); white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
    :host([hide-title]) .head .tt { visibility: hidden; }
    .box { margin-top: 10px; border-radius: 10px; padding: 10px 12px; background: var(--secondary-background-color, rgba(127,127,127,.08)); }
    .hint { font-size: 13px; color: var(--secondary-text-color); }
    .rh { display: flex; justify-content: space-between; gap: 8px; font-size: 12px; color: var(--secondary-text-color); margin-bottom: 8px; }
    .rh span { white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
    .cr { all: unset; cursor: pointer; display: grid; grid-template-columns: 1fr auto; gap: 4px 8px; width: 100%; box-sizing: border-box; padding: 4px 0 8px; --k: #2f9e44; }
    .cr:focus-visible, .act:focus-visible { outline: 2px solid var(--primary-color); outline-offset: 2px; }
    .cr.l-warn { --k: #e8590c; } .cr.l-high { --k: var(--rc-alert); } .cr.l-low { --k: #1098ad; } .cr.l-na { --k: var(--rc-idle); }
    .cl { font-size: 13px; font-weight: 500; color: var(--primary-text-color); white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
    .cv { font-size: 13px; font-weight: 500; color: color-mix(in srgb, var(--k) 70%, var(--primary-text-color)); white-space: nowrap; }
    .tr { grid-column: 1 / -1; position: relative; height: 8px; border-radius: 4px; background: color-mix(in srgb, var(--secondary-text-color) 20%, transparent); }
    .iz { position: absolute; top: 0; bottom: 0; border-radius: 4px; background: color-mix(in srgb, #2f9e44 38%, transparent); }
    .mk { position: absolute; top: -3px; width: 14px; height: 14px; margin-left: -7px; box-sizing: border-box; border-radius: 50%;
          background: var(--card-background-color, #fff); border: 3px solid var(--k); }
    .crv { display: block; width: 100%; height: 56px; }
    .crv polygon { fill: color-mix(in srgb, #e8590c 14%, transparent); }
    .crv polyline { fill: none; stroke: #e8590c; stroke-width: 2; vector-effect: non-scaling-stroke; }
    .ax { display: flex; justify-content: space-between; font-size: 11px; color: var(--secondary-text-color); margin-top: 2px; }
    .acts { display: flex; flex-wrap: wrap; align-items: center; gap: 8px; margin-top: 10px; }
    .act { all: unset; cursor: pointer; display: inline-flex; align-items: center; gap: 6px; min-height: 34px; padding: 0 12px; box-sizing: border-box;
           border-radius: 999px; font-size: 12px; font-weight: 500; color: var(--primary-text-color);
           box-shadow: inset 0 0 0 1px color-mix(in srgb, var(--primary-text-color) 18%, transparent); }
    .act ha-icon { --mdc-icon-size: 16px; }
    .act:hover { background: color-mix(in srgb, var(--primary-color) 8%, transparent); }
    .act.on.w { color: color-mix(in srgb, #1c7ed6 60%, var(--primary-text-color)); background: color-mix(in srgb, #1c7ed6 8%, transparent); }
    .act.on.v { color: color-mix(in srgb, #1c7ed6 60%, var(--primary-text-color)); background: color-mix(in srgb, #1c7ed6 8%, transparent); }
    .nx { margin-left: auto; font-size: 12px; color: var(--secondary-text-color); }
    /* Illustrated header (banner): 90 px, edge to edge, the title on the sky at the left, the greenhouse at the right,
       a 10 px strip of grass at the bottom. The badge's icon is in the state's colour, grey when idle, by day and night. */
    .banner { position: relative; display: flex; height: 90px; margin: -12px -12px 0; overflow: hidden; background: linear-gradient(#cfe2f4, #f1f6fa);
              --bt: #0d2a45; --bs: #3b5b78; --ic: color-mix(in srgb, var(--c) 85%, #10283f); --sw: min(230px, 60%); }
    .banner.night { background: linear-gradient(#0d1729, #22344f); --bt: #fff; --bs: rgba(255,255,255,.78); --ic: color-mix(in srgb, var(--c) 72%, #fff); }
    .lvl-offline .banner, .lvl-none .banner { --ic: #6b7680; }
    .lvl-offline .banner.night, .lvl-none .banner.night { --ic: #a7b0b8; }
    .banner .hills { position: absolute; left: 0; right: 0; bottom: 10px; width: 100%; height: 80px; }
    .banner .head { position: relative; z-index: 1; flex: 1; min-width: 0; height: 80px; box-sizing: border-box;
                    padding: 0 calc(var(--sw) + 4px) 0 14px; flex-wrap: nowrap; }
    .banner .head::after { content: none; }
    .banner .badge { position: relative; color: var(--ic); background: rgba(255,255,255,.62); box-shadow: inset 0 0 0 1px rgba(13,42,69,.12); }
    .banner.night .badge { background: rgba(255,255,255,.12); box-shadow: inset 0 0 0 1px rgba(255,255,255,.14); }
    .banner .title { color: var(--bt); }
    .banner .subt { color: var(--bs); font-size: 13px; }
    .banner .room { position: absolute; right: 0; bottom: 10px; width: var(--sw); height: calc(80px * var(--sk, 1)); }
    .banner .ground { position: absolute; left: 0; right: 0; bottom: 0; height: 10px; background: #7fae58; box-shadow: inset 0 2px 0 #a6cf82; }
    .banner.night .ground { background: #24402c; box-shadow: inset 0 2px 0 #35583e; }
    /* The mini card's expand / collapse button: 24 px, frosted, 5 px from the banner's top right corner. */
    .banner .zoom { position: absolute; z-index: 2; top: 5px; right: 5px; width: 24px; height: 24px; margin: 0; color: #33506b;
                    background: rgba(255,255,255,.55); box-shadow: inset 0 0 0 1px rgba(255,255,255,.7); backdrop-filter: blur(4px); }
    .banner.night .zoom { color: #fff; background: rgba(255,255,255,.12); box-shadow: inset 0 0 0 1px rgba(255,255,255,.2); }
    .banner .zoom:hover { background: rgba(255,255,255,.75); color: #33506b; }
    .banner.night .zoom:hover { background: rgba(255,255,255,.22); color: #fff; }
    .banner .tt { min-width: 0; flex: 1 1 auto; }
    /* Status pill right after the title (see ghPlacePill). */
    .trow { display: flex; align-items: center; gap: 8px; min-width: 0; }
    .trow > .title { flex: 0 1 auto; min-width: 0; }
    .trow > .bpill, .trow > .pill { flex: none; max-width: none; }
    :host([hide-title]) .trow .title { visibility: hidden; }
    .head:has(.trow) { flex-wrap: nowrap; }
    .head:has(.trow)::after { content: none; }
    .bpill { display: inline-flex; align-items: center; gap: 4px; min-width: 0; box-sizing: border-box; overflow: hidden;
             white-space: nowrap; padding: 1px 8px; border-radius: 12px; font-size: 11px; font-weight: 500; line-height: 16px;
             background: color-mix(in srgb, var(--c) 18%, rgba(255,255,255,.78)); color: color-mix(in srgb, var(--c) 45%, #0d2a45); }
    .banner.night .bpill { background: color-mix(in srgb, var(--c) 30%, rgba(8,18,38,.55)); color: color-mix(in srgb, var(--c) 35%, #ffffff); }
    .bdot { width: 7px; height: 7px; border-radius: 50%; background: var(--c); flex: none; }
    .bpt { min-width: 0; overflow: hidden; text-overflow: ellipsis; }
    [data-wrap] .trow { display: contents; }
    [data-wrap] .trow > .bpill, [data-wrap] .trow > .pill { order: 9; align-self: flex-start; max-width: 100%; margin-top: 3px; }
    .banner[data-wrap] .trow > .bpill { max-width: calc(100cqw - 80px); }
    [data-wrap] .subt { white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
    [data-dot] .bpill { padding: 0; background: none; }
    [data-dot] .bpt, [data-dot] .trow > .pill .pt { position: absolute; width: 1px; height: 1px; overflow: hidden; clip-path: inset(50%); }
    [data-dot] .trow > .pill { padding: 0; width: 18px; height: 18px; justify-content: center; background: none; }
    [data-dot] .trow > .pill::before { content: ""; width: 8px; height: 8px; border-radius: 50%; background: var(--c); }
    @container (max-width: 200px) {
      .bpill { padding: 0; background: none; }
      .bpt, .trow > .pill .pt { position: absolute; width: 1px; height: 1px; overflow: hidden; clip-path: inset(50%); }
      .trow > .pill { padding: 0; width: 18px; height: 18px; justify-content: center; background: none; }
      .trow > .pill::before { content: ""; width: 8px; height: 8px; border-radius: 50%; background: var(--c); }
    }
    /* The mini card: the banner alone, its readings as chips on the sky. */
    ha-card.bn { padding: 0; }
    ha-card.bn > .banner { margin: 0; --sw: min(230px, 50%); }
    /* Narrower cards: the scene is drawn smaller (75 %, 62 %, then 50 % of its height, its left part cropped). */
    @container (max-width: 420px) { .banner, ha-card.bn > .banner { --sw: 172px; --sk: .75; } }
    @container (max-width: 340px) { .banner, ha-card.bn > .banner { --sw: 128px; --sk: .62; } }
    @container (max-width: 260px) { .banner, ha-card.bn > .banner { --sw: 80px; --sk: .5; } }
    /* The chips that do not fit wrap to a second line, hidden: never a chip cut to "R…". */
    .banner .rs { display: flex; flex-wrap: wrap; gap: 4px; height: 20px; margin: 3px 0 0 -2px; min-width: 0; overflow: hidden; }
    .banner .r { flex: none; line-height: 20px; padding: 0 7px; color: var(--bt); background: rgba(255,255,255,.62); }
    .banner.night .r { background: rgba(10,20,40,.4); }
    @media (prefers-reduced-motion: reduce) { .act { transition: none; } }
  `;
}

// ── Editor ───────────────────────────────────────────────────────────────────
const ghSchema = (booleans) => (lang) => [
  { name: "area", selector: { area: {} } },
  { name: "title", selector: { text: {} } },
  { name: "navigation_path", selector: { navigation: {} } },
  {
    name: "profile",
    selector: { select: { mode: "dropdown", options: Object.keys(GH_PROFILES).map((value) => ({ value, label: rcT(GH_I18N, lang, `profile_${value}`) })) } },
  },
  { name: "temperature", selector: { entity: { domain: "sensor", device_class: "temperature" } } },
  { name: "humidity", selector: { entity: { domain: "sensor", device_class: "humidity" } } },
  { name: "soil_moisture", selector: { entity: { domain: "sensor", device_class: "moisture" } } },
  { name: "illuminance", selector: { entity: { domain: "sensor", device_class: "illuminance" } } },
  { name: "vent", selector: { entity: { domain: ["cover", "fan", "switch", "valve"] } } },
  { name: "watering", selector: { entity: { domain: ["switch", "valve", "script"] } } },
  { name: "next_watering", selector: { entity: { domain: ["sensor", "input_datetime"] } } },
  ...rcBooleans(...booleans),
  {
    name: "illustration_theme",
    selector: { select: { mode: "dropdown", options: ["auto", "day", "night"].map((value) => ({ value, label: rcT(GH_I18N, lang, `ed_theme_${value}`) })) } },
  },
  ...rcAdvanced(GH_I18N, lang, "language"),
];

const GH_HELPERS = ["area", "title", "profile", "vent", "watering", "next_watering", "zoom", "language"];

const GreenhouseCardEditor = rcEditor({
  card: GreenhouseCard,
  helpers: GH_HELPERS,
  schema: ghSchema(["show_title", "show_subtitle", "illustration", "show_history", "animations"]),
});

rcRegister(GreenhouseCard, GreenhouseCardEditor, "Greenhouse Card", "A greenhouse, illustrated: temperature, humidity, soil and light against the ideal range of your crops, the last 24 hours, the vent and the watering");

// ── Mini card ────────────────────────────────────────────────────────────────
// The greenhouse on two lines: the banner, the temperature, humidity and soil moisture as chips; the zoom button opens
// the full card in place.
class GreenhouseMiniCard extends rcMini(GreenhouseCard, "greenhouse-mini-card", "") {
  getCardSize() {
    return this._zoomed ? super.getCardSize() : 1;
  }

  _drawMini(m) {
    const night = this._night();
    if (!this._changed(["mini", m.state, m.measures.map((x) => x.v), m.vent, m.watering, m.dry, night, this._dark()])) return;
    const status = this._t(`st_${m.state === "none" ? "offline" : m.state}`);
    const chip = (id, text) => `<button class="r" data-id="${rcEsc(id)}" title="${rcEsc(text)}"><span>${rcEsc(text)}</span></button>`;
    const chips = m.none
      ? `<span class="r"><span>${rcEsc(this._t("no_entities"))}</span></span>`
      : m.measures
          .filter((x) => x.m !== "illuminance" && x.v != null)
          .map((x) => chip(x.id, this._value(x.m, x.v)))
          .join("");
    const c = this._config;
    // `illustration: false`: the plain mini card, like the full card's plain header.
    const drawn = c.illustration !== false
      ? this._fill(`lvl-${m.state} bn${this._dark() ? " dk" : ""}`, this._banner(m, chips ? `<div class="rs">${chips}</div>` : "", m.none ? "" : status))
      : this._paintMini({ level: m.state, icon: GH_ICONS[m.state], status: m.none ? "" : status, chips, cls: this._dark() ? " dk" : "", bindChips: false, title: m.name });
    if (!drawn) return;
    const root = this.shadowRoot;
    if (c.illustration !== false && c.navigation_path) rcBindNav(root.querySelector(".head"), c.navigation_path);
    for (const el of root.querySelectorAll(".r[data-id]")) el.addEventListener("click", () => rcMoreInfo(this, el.dataset.id));
    this._fitPill();
  }
}

const GreenhouseMiniCardEditor = rcEditor({
  card: GreenhouseMiniCard,
  helpers: GH_HELPERS,
  schema: ghSchema(["show_title", "show_subtitle", "illustration", "show_history", "animations", "zoom"]),
});

rcRegister(GreenhouseMiniCard, GreenhouseMiniCardEditor, "Greenhouse Mini Card", "The greenhouse on two lines: its scene, the temperature, humidity and soil moisture, with a zoom to the full card");
