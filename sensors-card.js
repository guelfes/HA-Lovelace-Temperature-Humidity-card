/*
 * Carte Climat - custom:sensors-card
 * Temperature and humidity sensors grouped by Home Assistant room.
 */
(() => {
  const CARD_VERSION = "1.0.0";
  const DEFAULTS = {
    title: "",
    icon: "mdi:home-thermometer-outline",
    areas: [],
    exclude: [],
    layout: "list",
    show_header: true,
    show_humidity: true,
    theme: "v2",
    language: "auto",
  };

  const I18N = {
    fr: {
      title: "Température & humidité", temperature: "Température", humidity: "Humidité",
      other_room: "Autres capteurs", none: "Aucun capteur trouvé",
      none_hint: "Ajoutez des capteurs sensor.* avec les classes température ou humidité.",
      unavailable: "Indisponible", values: "{temperature} · {humidity}",
    },
    en: {
      title: "Temperature & humidity", temperature: "Temperature", humidity: "Humidity",
      other_room: "Other sensors", none: "No sensors found",
      none_hint: "Add sensor.* entities with temperature or humidity device classes.",
      unavailable: "Unavailable", values: "{temperature} · {humidity}",
    },
  };

  const EDITOR_LABELS = {
    fr: { title: "Titre", icon: "Icône", areas: "Pièces affichées", exclude: "Capteurs à masquer",
      layout: "Affichage", show_header: "Afficher l'en-tête", show_humidity: "Afficher l'humidité",
      theme: "Couleurs", language: "Langue" },
    en: { title: "Title", icon: "Icon", areas: "Rooms shown", exclude: "Sensors to hide",
      layout: "Layout", show_header: "Show header", show_humidity: "Show humidity",
      theme: "Colours", language: "Language" },
  };

  const esc = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => ({
    "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;",
  }[c]));
  const uiLang = () => String(document.querySelector("home-assistant")?.hass?.locale?.language ||
    navigator.language || "fr").slice(0, 2);

  class SensorsCard extends HTMLElement {
    static getStubConfig() { return {}; }

    static getConfigForm() {
      return {
        schema: [
          { type: "grid", name: "", schema: [
            { name: "title", selector: { text: {} } },
            { name: "icon", selector: { icon: {} } },
          ] },
          { name: "areas", selector: { area: { multiple: true, entity: { domain: "sensor" } } } },
          { name: "exclude", selector: { entity: { multiple: true, filter: { domain: "sensor" } } } },
          { type: "grid", name: "", schema: [
            { name: "show_header", selector: { boolean: {} } },
            { name: "show_humidity", selector: { boolean: {} } },
          ] },
          { name: "layout", selector: { select: { mode: "dropdown", options: [
            { value: "list", label: "Liste" }, { value: "buttons", label: "Boutons" },
          ] } } },
          { name: "theme", selector: { select: { mode: "dropdown", options: [
            { value: "v2", label: "Bleu nuit (style MyElectricalData)" },
            { value: "auto", label: "Bleu nuit, clair si Home Assistant est en mode clair" },
            { value: "ha", label: "Thème de Home Assistant" },
          ] } } },
          { name: "language", selector: { select: { mode: "dropdown", options: [
            { value: "auto", label: "Langue de Home Assistant" },
            { value: "fr", label: "Français" }, { value: "en", label: "English" },
          ] } } },
        ],
        computeLabel: (s) => (EDITOR_LABELS[uiLang()] || EDITOR_LABELS.fr)[s.name] || s.name,
      };
    }

    setConfig(config) {
      this._config = { ...DEFAULTS, ...(config || {}) };
      for (const k of ["areas", "exclude"]) {
        const v = this._config[k];
        this._config[k] = Array.isArray(v) ? v : v ? [v] : [];
      }
      this._sig = null;
      if (!this.shadowRoot) this.attachShadow({ mode: "open" });
      this._render();
    }

    set hass(hass) {
      this._hass = hass;
      this._render();
    }

    getCardSize() { return 5; }
    getGridOptions() { return { columns: "full", rows: "auto", min_columns: 6 }; }

    _t() {
      const want = this._config.language === "auto"
        ? String(this._hass?.locale?.language || this._hass?.language || "fr").slice(0, 2)
        : this._config.language;
      return I18N[I18N[want] ? want : "fr"];
    }

    _areaOf(id) {
      const e = this._hass.entities?.[id];
      return e?.area_id || this._hass.devices?.[e?.device_id]?.area_id || null;
    }

    _visible(id) {
      const e = this._hass.entities?.[id];
      return !(e && (e.hidden || e.entity_category));
    }

    _sensorKind(id, state) {
      const dc = state.attributes?.device_class;
      if (dc === "temperature") return "temperature";
      if (dc === "humidity") return "humidity";
      const u = String(state.attributes?.unit_of_measurement || "").trim();
      if (u === "%" && /humid/i.test(state.attributes?.friendly_name || id)) return "humidity";
      if (/°|°C|°F|K|Celsius|Fahrenheit/.test(u)) return "temperature";
      return null;
    }

    _name(id, state) {
      const area = this._hass.areas?.[this._areaOf(id)]?.name || "";
      let name = state.attributes?.friendly_name || id;
      for (const word of [area, "Temperature", "Humidity", "Temperatur", "Température", "Humidité"]) {
        const re = new RegExp(`\\b${word.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}\\b`, "ig");
        name = name.replace(re, "").trim();
      }
      name = name.replace(/\s{2,}/g, " ").replace(/^[-\s]+|[-\s]+$/g, "");
      return name || state.attributes?.friendly_name || id;
    }

    _rooms() {
      const c = this._config;
      const exclude = new Set(c.exclude);
      const only = new Set(c.areas);
      const groups = new Map();

      for (const [id, state] of Object.entries(this._hass.states)) {
        if (!id.startsWith("sensor.") || exclude.has(id) || !this._visible(id)) continue;
        const kind = this._sensorKind(id, state);
        if (!kind) continue;
        const area = this._areaOf(id) || "";
        if (only.size && !only.has(area)) continue;
        if (!groups.has(area)) groups.set(area, []);
        groups.get(area).push({ id, kind, state });
      }

      const floors = this._hass.floors || {};
      const level = (a) => floors[this._hass.areas?.[a]?.floor_id]?.level ?? 999;
      const rooms = [...groups.entries()].map(([area, sensors]) => ({
        area,
        name: this._hass.areas?.[area]?.name || this._t().other_room,
        icon: this._hass.areas?.[area]?.icon || "mdi:door",
        sensors: sensors.sort((a, b) => this._name(a.id, a.state).localeCompare(this._name(b.id, b.state))),
      }));
      rooms.sort((a, b) => level(a.area) - level(b.area) || a.name.localeCompare(b.name));
      return rooms;
    }

    _themeClass() {
      const light = this._hass?.themes?.darkMode === false;
      if (this._config.theme === "ha") return `th-ha${light ? " light" : ""}`;
      if (this._config.theme === "auto" && light) return "light";
      return "";
    }

    _value(sensor) {
      const state = sensor.state;
      if (["unknown", "unavailable"].includes(state.state)) return this._t().unavailable;
      const unit = sensor.kind === "humidity"
        ? (state.attributes?.unit_of_measurement || "%")
        : (state.attributes?.unit_of_measurement || "°");
      const n = Number(state.state);
      if (Number.isFinite(n)) {
        const decimals = sensor.kind === "temperature" && n % 1 !== 0 ? 1 : 0;
        return `${n.toFixed(decimals)}${unit.startsWith("°") ? " " : ""}${unit}`;
      }
      return `${state.state}${unit ? ` ${unit}` : ""}`;
    }

    _sensorTile(sensor) {
      const T = this._t();
      const name = this._name(sensor.id, sensor.state);
      const label = sensor.kind === "temperature" ? T.temperature : T.humidity;
      const icon = sensor.kind === "temperature" ? "mdi:thermometer" : "mdi:water-percent";
      const unavailable = ["unknown", "unavailable"].includes(sensor.state.state);
      return `<button class="lc-sensor${unavailable ? " na" : ""}" data-act="info" data-id="${esc(sensor.id)}">
        <ha-icon icon="${icon}"></ha-icon>
        <span class="lc-label">${esc(label)}</span>
        <b>${esc(name)}</b>
        <strong>${esc(this._value(sensor))}</strong>
      </button>`;
    }

    _room(room, solo = false) {
      const c = this._config;
      const sensors = c.show_humidity
        ? room.sensors
        : room.sensors.filter((s) => s.kind !== "humidity");
      if (!sensors.length) return "";
      const content = c.layout === "buttons"
        ? `<div class="lc-grid">${sensors.map((s) => this._sensorTile(s)).join("")}</div>`
        : `<div class="lc-list">${sensors.map((s) => this._sensorRow(s)).join("")}</div>`;
      if (solo) return content;
      return `<section class="lc-room">
        <div class="lc-rh"><ha-icon icon="${esc(room.icon)}"></ha-icon><b>${esc(room.name)}</b></div>${content}
      </section>`;
    }

    _sensorRow(sensor) {
      const T = this._t();
      const name = this._name(sensor.id, sensor.state);
      const label = sensor.kind === "temperature" ? T.temperature : T.humidity;
      const icon = sensor.kind === "temperature" ? "mdi:thermometer" : "mdi:water-percent";
      const unavailable = ["unknown", "unavailable"].includes(sensor.state.state);
      return `<button class="lc-row${unavailable ? " na" : ""}" data-act="info" data-id="${esc(sensor.id)}">
        <span class="lc-icon"><ha-icon icon="${icon}"></ha-icon></span>
        <span class="lc-name"><b>${esc(name)}</b><small>${esc(label)}</small></span>
        <strong>${esc(this._value(sensor))}</strong>
      </button>`;
    }

    _render() {
      if (!this._config || !this._hass || !this.shadowRoot) return;
      const T = this._t();
      const rooms = this._rooms();
      const ids = rooms.flatMap((r) => r.sensors.map((s) => s.id));
      const sig = JSON.stringify([this._config, this._hass.states, this._hass.themes?.darkMode]);
      if (sig === this._sig) return;
      this._sig = sig;

      const head = this._config.show_header === false
        ? ""
        : `<header><div class="brand"><span class="logo"><ha-icon icon="${esc(this._config.icon || DEFAULTS.icon)}"></ha-icon></span>
          <div><div class="title">${esc(this._config.title || T.title)}</div></div></div></header>`;
      const body = !ids.length
        ? `<div class="empty"><b>${esc(T.none)}</b><span>${esc(T.none_hint)}</span></div>`
        : rooms.length === 1 ? this._room(rooms[0], true) : rooms.map((r) => this._room(r)).join("");

      this.shadowRoot.innerHTML = `${STYLE}<ha-card class="${this._themeClass()}">${head}<div class="lc-rooms">${body}</div></ha-card>`;
      this.shadowRoot.querySelectorAll("[data-act=info]").forEach((el) => {
        el.addEventListener("click", () => {
          const ev = new Event("hass-more-info", { bubbles: true, composed: true });
          ev.detail = { entityId: el.dataset.id };
          this.dispatchEvent(ev);
        });
      });
    }
  }

  const STYLE = `<style>
:host { --med-bg:#1a2434; --med-surface:#212d40; --med-line:#2f3d55; --med-text:#e7edf5; --med-muted:#8fa0b8;
  --med-accent:#1d93e3; --lc-warm:#f7c948; }
ha-card { display:block; background:var(--med-bg); color:var(--med-text); border:1px solid var(--med-line);
  border-radius:18px; overflow:hidden; padding-bottom:12px; container-type:inline-size; }
ha-card.light { --med-bg:#f4f6fa; --med-surface:#e8edf4; --med-line:#d3dbe6; --med-text:#1a2434;
  --med-muted:#5b6b82; --med-accent:#1673b8; --lc-warm:#b37a00; }
ha-card.th-ha { --med-bg:var(--ha-card-background,var(--card-background-color)); --med-surface:color-mix(in srgb,var(--primary-text-color,#000) 6%,transparent);
  --med-line:var(--divider-color,rgba(127,127,127,.25)); --med-text:var(--primary-text-color); --med-muted:var(--secondary-text-color);
  --med-accent:var(--primary-color,#1d93e3); border-radius:var(--ha-card-border-radius,12px); }
header { display:flex; align-items:center; gap:12px; padding:14px 16px 8px; }
.brand { display:flex; align-items:center; gap:10px; }.logo { display:grid; place-items:center; width:38px; height:38px;
  border-radius:11px; background:var(--med-surface); }.logo ha-icon { --mdc-icon-size:22px; color:var(--lc-warm); }
.title { font-size:1.12rem; font-weight:700; }.lc-rooms { display:flex; flex-direction:column; gap:10px; padding:0 12px; }
.lc-room { border:1px solid var(--med-line); border-radius:14px; padding:8px; }.lc-rh { display:flex; align-items:center;
  gap:8px; padding:2px 4px 6px; }.lc-rh ha-icon { --mdc-icon-size:18px; color:var(--med-muted); }.lc-rh b { font-size:.92rem; }
.lc-list { display:grid; grid-template-columns:1fr; gap:6px; }@container (min-width:560px){.lc-list{grid-template-columns:1fr 1fr}}
.lc-row { width:100%; display:flex; align-items:center; gap:10px; min-width:0; border:1px solid transparent;
  border-radius:12px; background:var(--med-surface); color:var(--med-text); padding:8px 10px; cursor:pointer; }
.lc-row:hover { border-color:var(--med-accent); }.lc-row.na { opacity:.55; }.lc-icon { width:38px; height:38px; display:grid;
  place-items:center; border-radius:50%; background:color-mix(in srgb,var(--med-text) 8%,transparent); }.lc-icon ha-icon {
  --mdc-icon-size:21px; color:var(--lc-warm); }.lc-name { flex:1; min-width:0; display:flex; flex-direction:column; text-align:left;
  }.lc-name b { overflow:hidden; text-overflow:ellipsis; white-space:nowrap; }.lc-name small { color:var(--med-muted); }
.lc-row strong { font-size:1rem; font-variant-numeric:tabular-nums; }.lc-grid { display:grid;
  grid-template-columns:repeat(auto-fill,minmax(118px,1fr)); gap:8px; }.lc-sensor { min-height:96px; display:flex;
  flex-direction:column; align-items:center; justify-content:center; gap:5px; border:1px solid var(--med-line);
  border-radius:14px; background:var(--med-surface); color:var(--med-text); padding:10px 8px; cursor:pointer; }
.lc-sensor:hover { border-color:var(--med-accent); }.lc-sensor ha-icon { --mdc-icon-size:26px; color:var(--lc-warm); }
.lc-sensor b { max-width:100%; overflow:hidden; text-overflow:ellipsis; white-space:nowrap; font-size:.84rem; }
.lc-sensor strong { font-size:1.1rem; }.lc-label { font-size:.72rem; color:var(--med-muted); }.lc-sensor.na { opacity:.55; }
.empty { display:flex; flex-direction:column; gap:6px; padding:8px 4px 4px; }.empty span { color:var(--med-muted); }
</style>`;

  if (!customElements.get("sensors-card")) customElements.define("sensors-card", SensorsCard);
  window.customCards = window.customCards || [];
  if (!window.customCards.some((c) => c.type === "sensors-card")) {
    window.customCards.push({
      type: "sensors-card",
      name: "Température & humidité",
      description: "Capteurs de température et humidité regroupés par pièce.",
      preview: true,
      documentationURL: "https://github.com/guelfes/HA-Lovelace-Temperature-Humidity-card",
    });
  }
  console.info(`%c SENSORS-CARD %c ${CARD_VERSION} `, "background:#1d93e3;color:#fff;font-weight:700", "background:#1d93e3;color:#fff");
})();
