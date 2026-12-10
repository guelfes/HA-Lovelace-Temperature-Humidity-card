/*
 * Carte Climat - custom:sensors-card
 * Temperature and humidity sensors grouped by Home Assistant room.
 */
(() => {
  const CARD_VERSION = "1.2.15";
  const DEFAULTS = {
    title: "",
    icon: "mdi:home-thermometer-outline",
    areas: [],
    exclude: [],
    threshold_exclude: [],
    layout: "list",
    show_header: true,
    show_humidity: true,
    show_device_name: true,
    combine_temperature_humidity: false,
    show_temperature_graph: false,
    show_battery_alert: false,
    battery_low: 20,
    show_temperature_alert: false,
    temperature_low: 18,
    temperature_high: 26,
    show_humidity_alert: false,
    humidity_low: 30,
    humidity_high: 50,
    theme: "v2",
    language: "auto",
  };

  const I18N = {
    fr: {
      title: "Température & humidité", temperature: "Température", humidity: "Humidité",
      pressure: "Pression",
      other_room: "Autres capteurs", none: "Aucun capteur trouvé",
      none_hint: "Ajoutez des capteurs sensor.* avec les classes température ou humidité.",
      unavailable: "Indisponible", values: "{temperature} · {humidity}",
      battery: "Batterie", alert_low: "Valeur basse", alert_high: "Valeur haute",
      battery_low_alert: "Batterie faible", graph: "Évolution 24 h",
      modal_title: "Détails du capteur", current: "Valeur actuelle", status: "Statut",
      normal: "Dans les seuils", exceeded: "Seuil dépassé", excluded: "Exclu des seuils",
      thresholds: "Seuils configurés", low: "Seuil bas", high: "Seuil haut",
      entity: "Entité", room: "Pièce", device: "Appareil", close: "Fermer",
    },
    en: {
      title: "Temperature & humidity", temperature: "Temperature", humidity: "Humidity",
      pressure: "Pressure",
      other_room: "Other sensors", none: "No sensors found",
      none_hint: "Add sensor.* entities with temperature or humidity device classes.",
      unavailable: "Unavailable", values: "{temperature} · {humidity}",
      battery: "Battery", alert_low: "Low value", alert_high: "High value",
      battery_low_alert: "Low battery", graph: "24-hour history",
      modal_title: "Sensor details", current: "Current value", status: "Status",
      normal: "Within thresholds", exceeded: "Threshold exceeded", excluded: "Excluded from thresholds",
      thresholds: "Configured thresholds", low: "Low threshold", high: "High threshold",
      entity: "Entity", room: "Room", device: "Device", close: "Close",
    },
  };

  const EDITOR_LABELS = {
    fr: { title: "Titre", icon: "Icône", areas: "Pièces affichées", exclude: "Capteurs à masquer",
      layout: "Affichage", show_header: "Afficher l'en-tête", show_humidity: "Afficher l'humidité",
      show_device_name: "Afficher le nom de l'appareil", combine_temperature_humidity: "Regrouper température et humidité",
      show_temperature_graph: "Afficher l'évolution de la température (24 h)",
      threshold_exclude: "Capteurs exclus des seuils",
      show_battery_alert: "Afficher l'alerte batterie", battery_low: "Seuil d'alerte batterie (%)",
      show_temperature_alert: "Afficher les alertes de température",
      temperature_low: "Température basse (°)", temperature_high: "Température haute (°)",
      show_humidity_alert: "Afficher les alertes d'humidité",
      humidity_low: "Humidité basse (%) — OMS conseillé : 30 %",
      humidity_high: "Humidité haute (%) — OMS conseillé : 50 %",
      theme: "Couleurs", language: "Langue" },
    en: { title: "Title", icon: "Icon", areas: "Rooms shown", exclude: "Sensors to hide",
      layout: "Layout", show_header: "Show header", show_humidity: "Show humidity",
      show_device_name: "Show device name", combine_temperature_humidity: "Combine temperature and humidity",
      show_temperature_graph: "Show temperature history (24h)",
      threshold_exclude: "Sensors excluded from thresholds",
      show_battery_alert: "Show battery alert", battery_low: "Battery alert threshold (%)",
      show_temperature_alert: "Show temperature alerts",
      temperature_low: "Low temperature (°)", temperature_high: "High temperature (°)",
      show_humidity_alert: "Show humidity alerts",
      humidity_low: "Low humidity (%) — WHO guide: 30%",
      humidity_high: "High humidity (%) — WHO guide: 50%",
      theme: "Colours", language: "Language" },
  };

  class SensorsCardEditor extends HTMLElement {
    setConfig(config) {
      this._config = { ...DEFAULTS, ...(config || {}) };
      this._render();
    }

    set hass(hass) {
      this._hass = hass;
      this._render();
    }

    constructor() {
      super();
      this.attachShadow({ mode: "open" });
    }

    _render() {
      if (!this._config || !this._hass) return;
      const lang = uiLang();
      const labels = EDITOR_LABELS[lang] || EDITOR_LABELS.fr;
      const fr = lang === "fr";
      let form = this.shadowRoot.querySelector("ha-form");
      if (!form) {
        this.shadowRoot.innerHTML = `
          <style>
            :host { display:block; }
          </style>
          <ha-form></ha-form>
        `;
        form = this.shadowRoot.querySelector("ha-form");
        form.addEventListener("value-changed", (event) => {
          event.stopPropagation();
          const config = event.detail?.value;
          if (!config) return;
          this._config = { ...config };
          this.dispatchEvent(new CustomEvent("config-changed", {
            bubbles: true,
            composed: true,
            detail: { config: this._config },
          }));
        });
      }
      const hassSig = this._hass?.language || this._hass?.locale?.language || "";
      if (form._scSensorsHassSig !== hassSig) {
        form.hass = this._hass;
        form._scSensorsHassSig = hassSig;
      }
      const dataSig = JSON.stringify(this._config);
      if (form._scSensorsDataSig !== dataSig) {
        form.data = this._config;
        form._scSensorsDataSig = dataSig;
      }
      const schema = [
        { type: "expandable", name: "general", title: fr ? "Général" : "General", icon: "mdi:tune", expanded: true, flatten: true, schema: [
          { type: "grid", name: "", schema: [
            { name: "title", selector: { text: {} } },
            { name: "icon", selector: { icon: {} } },
          ] },
          { name: "areas", selector: { area: { multiple: true, entity: { domain: "sensor" } } } },
          { name: "exclude", selector: { entity: { multiple: true, filter: [
            { domain: "sensor", device_class: "temperature" },
            { domain: "sensor", device_class: "humidity" },
            { domain: "sensor", device_class: "pressure" },
            { domain: "sensor", device_class: "atmospheric_pressure" },
          ] } } },
        ] },
        { type: "expandable", name: "display", title: fr ? "Affichage" : "Display", icon: "mdi:view-dashboard", expanded: true, flatten: true, schema: [
          { type: "grid", name: "", schema: [
            { name: "show_header", selector: { boolean: {} } },
            { name: "show_humidity", selector: { boolean: {} } },
            { name: "show_device_name", selector: { boolean: {} } },
            { name: "combine_temperature_humidity", selector: { boolean: {} } },
          ] },
          { name: "layout", selector: { select: { mode: "dropdown", options: [
            { value: "list", label: fr ? "Liste" : "List" },
            { value: "buttons", label: fr ? "Boutons" : "Buttons" },
          ] } } },
        ] },
        { type: "expandable", name: "graph", title: fr ? "Graphique" : "Chart", icon: "mdi:chart-line", flatten: true, schema: [
          { name: "show_temperature_graph", selector: { boolean: {} } },
        ] },
        { type: "expandable", name: "battery", title: fr ? "Alerte batterie" : "Battery alert", icon: "mdi:battery-alert", flatten: true, schema: [
          { name: "show_battery_alert", selector: { boolean: {} } },
          { name: "battery_low", visible: { field: "show_battery_alert", value: true }, selector: { number: { min: 0, max: 100, step: 1, mode: "box", unit_of_measurement: "%" } } },
        ] },
        { type: "expandable", name: "temperature", title: fr ? "Seuils de température" : "Temperature thresholds", icon: "mdi:thermometer", flatten: true, schema: [
          { name: "show_temperature_alert", selector: { boolean: {} } },
          { name: "temperature_low", visible: { field: "show_temperature_alert", value: true }, selector: { number: { min: -50, max: 100, step: 0.5, mode: "box" } } },
          { name: "temperature_high", visible: { field: "show_temperature_alert", value: true }, selector: { number: { min: -50, max: 100, step: 0.5, mode: "box" } } },
        ] },
        { type: "expandable", name: "humidity", title: fr ? "Seuils d'humidité" : "Humidity thresholds", icon: "mdi:water-percent", flatten: true, schema: [
          { name: "show_humidity_alert", selector: { boolean: {} } },
          { name: "humidity_low", visible: { field: "show_humidity_alert", value: true }, selector: { number: { min: 0, max: 100, step: 1, mode: "box", unit_of_measurement: "%" } } },
          { name: "humidity_high", visible: { field: "show_humidity_alert", value: true }, selector: { number: { min: 0, max: 100, step: 1, mode: "box", unit_of_measurement: "%" } } },
        ] },
        { type: "expandable", name: "threshold_exclusions", title: fr ? "Exceptions des seuils" : "Threshold exceptions", icon: "mdi:filter-off", flatten: true, schema: [
          { name: "threshold_exclude", selector: { entity: { multiple: true, filter: [
            { domain: "sensor", device_class: "temperature" },
            { domain: "sensor", device_class: "humidity" },
          ] } } },
        ] },
        { type: "expandable", name: "appearance", title: fr ? "Thème et langue" : "Theme and language", icon: "mdi:palette", flatten: true, schema: [
          { name: "theme", selector: { select: { mode: "dropdown", options: [
            { value: "v2", label: fr ? "Bleu nuit (style MyElectricalData)" : "Night blue (MyElectricalData style)" },
            { value: "auto", label: fr ? "Bleu nuit, clair si Home Assistant est en mode clair" : "Night blue, light when Home Assistant is light" },
            { value: "ha", label: "Thème de Home Assistant" },
          ] } } },
          { name: "language", selector: { select: { mode: "dropdown", options: [
            { value: "auto", label: fr ? "Langue de Home Assistant" : "Home Assistant language" },
            { value: "fr", label: "Français" },
            { value: "en", label: "English" },
          ] } } },
        ] },
      ];
      if (form._scSensorsSig !== lang) {
        form.schema = schema;
        form.computeLabel = (field) => labels[field.name] || field.name;
        form._scSensorsSig = lang;
      }
    }
  }

  const esc = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => ({
    "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;",
  }[c]));
  const uiLang = () => String(document.querySelector("home-assistant")?.hass?.locale?.language ||
    navigator.language || "fr").slice(0, 2);

  class SensorsCard extends HTMLElement {
    constructor() {
      super();
      this._history = new Map();
      this._historyLoading = new Set();
      this._modal = null;
      this._roomOpen = new Map();
    }

    static getStubConfig() { return {}; }

    static getConfigElement() {
      return document.createElement("sensors-card-editor");
    }

    static getConfigForm() {
      return {
        schema: [
          { type: "grid", name: "", schema: [
            { name: "title", selector: { text: {} } },
            { name: "icon", selector: { icon: {} } },
          ] },
          { name: "areas", selector: { area: { multiple: true, entity: { domain: "sensor" } } } },
          { name: "exclude", selector: { entity: { multiple: true, filter: [
            { domain: "sensor", device_class: "temperature" },
            { domain: "sensor", device_class: "humidity" },
            { domain: "sensor", device_class: "pressure" },
            { domain: "sensor", device_class: "atmospheric_pressure" },
          ] } } },
          { type: "grid", name: "", schema: [
            { name: "show_header", selector: { boolean: {} } },
            { name: "show_humidity", selector: { boolean: {} } },
            { name: "show_device_name", selector: { boolean: {} } },
            { name: "combine_temperature_humidity", selector: { boolean: {} } },
            { name: "show_temperature_graph", selector: { boolean: {} } },
          ] },
          { type: "grid", name: "", schema: [
            { name: "show_battery_alert", selector: { boolean: {} } },
            { name: "battery_low", visible: { field: "show_battery_alert", value: true }, selector: { number: { min: 0, max: 100, step: 1, mode: "box", unit_of_measurement: "%" } } },
          ] },
          { type: "grid", name: "", schema: [
            { name: "show_temperature_alert", selector: { boolean: {} } },
            { name: "temperature_low", visible: { field: "show_temperature_alert", value: true }, selector: { number: { min: -50, max: 100, step: 0.5, mode: "box" } } },
            { name: "temperature_high", visible: { field: "show_temperature_alert", value: true }, selector: { number: { min: -50, max: 100, step: 0.5, mode: "box" } } },
          ] },
          { type: "grid", name: "", schema: [
            { name: "show_humidity_alert", selector: { boolean: {} } },
            { name: "humidity_low", visible: { field: "show_humidity_alert", value: true }, selector: { number: { min: 0, max: 100, step: 1, mode: "box", unit_of_measurement: "%" } } },
            { name: "humidity_high", visible: { field: "show_humidity_alert", value: true }, selector: { number: { min: 0, max: 100, step: 1, mode: "box", unit_of_measurement: "%" } } },
          ] },
          { name: "threshold_exclude", selector: { entity: { multiple: true, filter: [
            { domain: "sensor", device_class: "temperature" },
            { domain: "sensor", device_class: "humidity" },
          ] } } },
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
        computeLabel: (s) => s?.name
          ? (EDITOR_LABELS[uiLang()] || EDITOR_LABELS.fr)[s.name] || s.name
          : "",
      };
    }

    setConfig(config) {
      this._config = { ...DEFAULTS, ...(config || {}) };
      for (const k of ["areas", "exclude", "threshold_exclude"]) {
        const v = this._config[k];
        this._config[k] = Array.isArray(v) ? v : v ? [v] : [];
      }
      for (const k of [
        "show_header", "show_humidity", "show_device_name", "combine_temperature_humidity",
        "show_temperature_graph", "show_battery_alert", "show_temperature_alert", "show_humidity_alert",
      ]) {
        if (typeof this._config[k] === "string") this._config[k] = this._config[k] === "true";
      }
      for (const k of [
        "battery_low", "temperature_low", "temperature_high", "humidity_low", "humidity_high",
      ]) {
        const n = Number(this._config[k]);
        if (Number.isFinite(n)) this._config[k] = n;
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
      if (dc === "atmospheric_pressure" || dc === "pressure") return "pressure";
      if (dc === "battery" || /battery|batterie/i.test(state.attributes?.friendly_name || id)) return "battery";
      const u = String(state.attributes?.unit_of_measurement || "").trim();
      if (u === "%" && /humid/i.test(state.attributes?.friendly_name || id)) return "humidity";
      if (/hpa|kpa|mbar|bar|inHg|mmHg/i.test(u)) return "pressure";
      if (/°|°C|°F|K|Celsius|Fahrenheit/.test(u)) return "temperature";
      return null;
    }

    _name(id, state) {
      const friendlyName = String(state.attributes?.friendly_name || "").trim();
      return friendlyName || id;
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
        if (!["temperature", "humidity", "pressure", "battery"].includes(kind)) continue;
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
        : sensor.kind === "pressure"
          ? (state.attributes?.unit_of_measurement || "hPa")
          : sensor.kind === "battery"
            ? (state.attributes?.unit_of_measurement || "%")
            : (state.attributes?.unit_of_measurement || "°");
      const n = Number(state.state);
      if (Number.isFinite(n)) {
        const decimals = sensor.kind === "temperature" && n % 1 !== 0 ? 1 : 0;
        return `${n.toFixed(decimals)}${unit.startsWith("°") ? " " : ""}${unit}`;
      }
      return `${state.state}${unit ? ` ${unit}` : ""}`;
    }

    _deviceId(sensor) {
      return this._hass.entities?.[sensor.id]?.device_id || null;
    }

    _numeric(sensor) {
      const n = Number(sensor?.state?.state);
      return Number.isFinite(n) ? n : null;
    }

    _sensorAlert(sensor) {
      if (!sensor) return "";
      const c = this._config;
      if (c.threshold_exclude?.includes(sensor.id)) return "";
      const n = this._numeric(sensor);
      if (n === null) return "";
      const T = this._t();
      if (sensor.kind === "temperature" && c.show_temperature_alert) {
        if (n < Number(c.temperature_low)) return `${T.alert_low}: ${c.temperature_low}°`;
        if (n > Number(c.temperature_high)) return `${T.alert_high}: ${c.temperature_high}°`;
      }
      if (sensor.kind === "humidity" && c.show_humidity_alert) {
        if (n < Number(c.humidity_low)) return `${T.alert_low}: ${c.humidity_low}%`;
        if (n > Number(c.humidity_high)) return `${T.alert_high}: ${c.humidity_high}%`;
      }
      if (sensor.kind === "battery" && c.show_battery_alert && n <= Number(c.battery_low)) {
        return T.battery_low_alert;
      }
      return "";
    }

    _pairSensors(sensors) {
      const temperatures = sensors.filter((s) => s.kind === "temperature");
      const humidities = sensors.filter((s) => s.kind === "humidity");
      const pressures = sensors.filter((s) => s.kind === "pressure");
      const batteries = sensors.filter((s) => s.kind === "battery");
      const usedHumidities = new Set();
      const usedPressures = new Set();
      const pairs = [];

      for (const temperature of temperatures) {
        const deviceId = this._deviceId(temperature);
        let humidity = null;
        if (deviceId) humidity = humidities.find((s) => !usedHumidities.has(s.id) && this._deviceId(s) === deviceId);
        if (!humidity && humidities.length - usedHumidities.size === 1) humidity = humidities.find((s) => !usedHumidities.has(s.id));
        if (humidity) usedHumidities.add(humidity.id);

        let pressure = null;
        if (deviceId) pressure = pressures.find((s) => !usedPressures.has(s.id) && this._deviceId(s) === deviceId);
        if (!pressure && pressures.length - usedPressures.size === 1) pressure = pressures.find((s) => !usedPressures.has(s.id));
        if (pressure) usedPressures.add(pressure.id);

        let battery = null;
        if (deviceId) battery = batteries.find((s) => this._deviceId(s) === deviceId);
        pairs.push({ temperature, humidity: humidity || null, pressure: pressure || null, battery: battery || null });
      }

      const pairedTemperatureIds = new Set(pairs.map((p) => p.temperature?.id).filter(Boolean));
      const pairedHumidityIds = usedHumidities;
      const pairedPressureIds = new Set(pairs.map((p) => p.pressure?.id).filter(Boolean));
      for (const sensor of sensors) {
        if (sensor.kind === "temperature" && pairedTemperatureIds.has(sensor.id)) continue;
        if (sensor.kind === "humidity" && pairedHumidityIds.has(sensor.id)) continue;
        if (sensor.kind === "pressure" && pairedPressureIds.has(sensor.id)) continue;
        if (sensor.kind === "battery") continue;
        pairs.push({
          temperature: sensor.kind === "temperature" ? sensor : null,
          humidity: sensor.kind === "humidity" ? sensor : null,
          pressure: sensor.kind === "pressure" ? sensor : null,
          battery: null,
        });
      }

      const attachedBatteries = new Set();
      for (const battery of batteries) {
        const deviceId = this._deviceId(battery);
        const pair = pairs.find((p) => (p.temperature && this._deviceId(p.temperature) === deviceId) ||
          (p.humidity && this._deviceId(p.humidity) === deviceId) ||
          (p.pressure && this._deviceId(p.pressure) === deviceId));
        if (pair) {
          pair.battery = battery;
          attachedBatteries.add(battery.id);
        }
      }
      for (const battery of batteries) {
        if (!attachedBatteries.has(battery.id)) pairs.push({ temperature: null, humidity: null, pressure: null, battery });
      }
      return pairs;
    }

    _batteryBadge(pair) {
      return "";
    }

    _combinedTile(pair) {
      const T = this._t();
      const temperature = pair.temperature;
      const humidity = pair.humidity;
      const pressure = pair.pressure;
      const main = temperature || humidity || pressure;
      if (!main) {
        if (!pair.battery) return "";
        const batteryAlert = this._sensorAlert(pair.battery);
        const name = this._config.show_device_name === false ? "" : this._name(pair.battery.id, pair.battery.state);
        return `<button class="lc-sensor lc-combined${batteryAlert ? " lc-alert" : ""}" data-act="info" data-ids="${esc(pair.battery.id)}">
          ${name ? `<b class="lc-combined-name">${esc(name)}</b>` : ""}
          <small>${esc(T.battery)}</small><strong>${esc(this._value(pair.battery))}</strong>
          ${this._batteryBadge(pair)}
        </button>`;
      }
      const name = this._config.show_device_name === false ? "" : this._name(main.id, main.state);
      const tempAlert = temperature ? this._sensorAlert(temperature) : "";
      const humidAlert = humidity ? this._sensorAlert(humidity) : "";
      const alert = tempAlert || humidAlert;
      const pairIds = [temperature?.id, humidity?.id, pair.pressure?.id, pair.battery?.id].filter(Boolean).join(",");
      return `<button class="lc-sensor lc-combined${alert ? " lc-alert" : ""}" data-act="info" data-ids="${esc(pairIds)}">
        ${name ? `<b class="lc-combined-name">${esc(name)}</b>` : ""}
        ${temperature ? `<span class="lc-combined-value"><ha-icon icon="mdi:thermometer"></ha-icon><small>${esc(T.temperature)}</small><strong>${esc(this._value(temperature))}</strong></span>` : ""}
        ${temperature && this._config.show_temperature_graph ? this._sparkline(temperature) : ""}
        ${humidity ? `<span class="lc-combined-value"><ha-icon icon="mdi:water-percent"></ha-icon><small>${esc(T.humidity)}</small><strong>${esc(this._value(humidity))}</strong></span>` : ""}
        ${pressure ? `<span class="lc-combined-value"><ha-icon icon="mdi:gauge"></ha-icon><small>${esc(T.pressure)}</small><strong>${esc(this._value(pressure))}</strong></span>` : ""}
        ${pair.battery ? `<span class="lc-combined-value"><ha-icon icon="mdi:battery"></ha-icon><small>${esc(T.battery)}</small><strong>${esc(this._value(pair.battery))}</strong></span>` : ""}
        ${this._batteryBadge(pair)}
      </button>`;
    }

    _combinedRow(pair) {
      const T = this._t();
      const temperature = pair.temperature;
      const humidity = pair.humidity;
      const pressure = pair.pressure;
      const main = temperature || humidity || pressure;
      if (!main) {
        if (!pair.battery) return "";
        const batteryAlert = this._sensorAlert(pair.battery);
        const name = this._config.show_device_name === false ? "" : this._name(pair.battery.id, pair.battery.state);
        return `<button class="lc-row lc-combined-row${batteryAlert ? " lc-alert" : ""}" data-act="info" data-ids="${esc(pair.battery.id)}">
          <span class="lc-icon"><ha-icon icon="mdi:battery"></ha-icon></span>
          ${name ? `<span class="lc-name"><b>${esc(name)}</b><small>${esc(T.battery)}</small></span>` : `<span class="lc-name"><small>${esc(T.battery)}</small></span>`}
          <strong>${esc(this._value(pair.battery))}</strong>${this._batteryBadge(pair)}
        </button>`;
      }
      const name = this._config.show_device_name === false ? "" : this._name(main.id, main.state);
      const tempAlert = temperature ? this._sensorAlert(temperature) : "";
      const humidAlert = humidity ? this._sensorAlert(humidity) : "";
      const alert = tempAlert || humidAlert;
      const pairIds = [temperature?.id, humidity?.id, pair.pressure?.id, pair.battery?.id].filter(Boolean).join(",");
      return `<button class="lc-row lc-combined-row${alert ? " lc-alert" : ""}" data-act="info" data-ids="${esc(pairIds)}">
        <span class="lc-combined-head">
          <span class="lc-icon"><ha-icon icon="mdi:home-thermometer"></ha-icon></span>
          <span class="lc-name">${name ? `<b>${esc(name)}</b>` : ""}</span>
        </span>
        <span class="lc-combined-values">
          ${temperature ? `<span><small>${esc(T.temperature)}</small><strong>${esc(this._value(temperature))}</strong></span>` : ""}
          ${temperature && this._config.show_temperature_graph ? this._sparkline(temperature) : ""}
          ${humidity ? `<span><small>${esc(T.humidity)}</small><strong>${esc(this._value(humidity))}</strong></span>` : ""}
          ${pressure ? `<span><small>${esc(T.pressure)}</small><strong>${esc(this._value(pressure))}</strong></span>` : ""}
          ${pair.battery ? `<span><small>${esc(T.battery)}</small><strong>${esc(this._value(pair.battery))}</strong></span>` : ""}
        </span>
        ${this._batteryBadge(pair)}
      </button>`;
    }

    _sensorTile(sensor) {
      const T = this._t();
      const name = this._config.show_device_name === false ? "" : this._name(sensor.id, sensor.state);
      const label = sensor.kind === "temperature" ? T.temperature : sensor.kind === "pressure" ? T.pressure : sensor.kind === "battery" ? T.battery : T.humidity;
      const icon = sensor.kind === "temperature" ? "mdi:thermometer" : sensor.kind === "pressure" ? "mdi:gauge" : sensor.kind === "battery" ? "mdi:battery" : "mdi:water-percent";
      const unavailable = ["unknown", "unavailable"].includes(sensor.state.state);
      const alert = this._sensorAlert(sensor);
      return `<button class="lc-sensor${unavailable ? " na" : ""}${alert ? " lc-alert" : ""}" data-act="info" data-id="${esc(sensor.id)}">
        <ha-icon icon="${icon}"></ha-icon>
        <span class="lc-label">${esc(label)}</span>
        ${name ? `<b>${esc(name)}</b>` : ""}
        <strong>${esc(this._value(sensor))}</strong>
        ${sensor.kind === "temperature" && this._config.show_temperature_graph
          ? `<span class="lc-sensor-history">${this._sparkline(sensor)}</span>`
          : ""}
      </button>`;
    }

    _room(room, solo = false) {
      const c = this._config;
      const sensors = c.show_humidity
        ? room.sensors
        : room.sensors.filter((s) => s.kind !== "humidity");
      const allowedSensors = sensors.filter((s) => ["temperature", "humidity", "pressure"].includes(s.kind));
      const visibleSensors = c.show_battery_alert
        ? [...allowedSensors, ...sensors.filter((s) => s.kind === "battery")]
        : allowedSensors;
      if (!visibleSensors.length) return "";
      const combined = c.combine_temperature_humidity ? this._pairSensors(visibleSensors) : null;
      const content = c.layout === "buttons"
        ? `<div class="lc-grid">${combined ? combined.map((p) => this._combinedTile(p)).join("") : visibleSensors.map((s) => this._sensorTile(s)).join("")}</div>`
        : `<div class="lc-list">${combined ? combined.map((p) => this._combinedRow(p)).join("") : visibleSensors.map((s) => this._sensorRow(s)).join("")}</div>`;
      if (solo) return content;
      const count = visibleSensors.length;
      const open = this._roomOpen.get(room.area) !== false;
      return `<details class="lc-room" ${open ? "open" : ""} data-room="${esc(room.area)}">
        <summary class="lc-rh"><span class="lc-rh-name"><ha-icon icon="${esc(room.icon)}"></ha-icon><b>${esc(room.name)}</b></span><span class="lc-rh-count">${count}</span><ha-icon class="lc-rh-chevron" icon="mdi:chevron-down"></ha-icon></summary>
        ${content}
      </details>`;
    }

    _sensorRow(sensor) {
      const T = this._t();
      const name = this._config.show_device_name === false ? "" : this._name(sensor.id, sensor.state);
      const label = sensor.kind === "temperature" ? T.temperature : sensor.kind === "pressure" ? T.pressure : sensor.kind === "battery" ? T.battery : T.humidity;
      const icon = sensor.kind === "temperature" ? "mdi:thermometer" : sensor.kind === "pressure" ? "mdi:gauge" : sensor.kind === "battery" ? "mdi:battery" : "mdi:water-percent";
      const unavailable = ["unknown", "unavailable"].includes(sensor.state.state);
      const alert = this._sensorAlert(sensor);
      return `<button class="lc-row${unavailable ? " na" : ""}${alert ? " lc-alert" : ""}" data-act="info" data-id="${esc(sensor.id)}">
        <span class="lc-icon"><ha-icon icon="${icon}"></ha-icon></span>
        <span class="lc-name">${name ? `<b>${esc(name)}</b>` : ""}<small>${esc(label)}</small></span>
        <span class="lc-values"><strong>${esc(this._value(sensor))}</strong></span>
        ${sensor.kind === "temperature" && this._config.show_temperature_graph
          ? `<span class="lc-sensor-history">${this._sparkline(sensor)}</span>`
          : ""}
      </button>`;
    }

    _loadHistory(sensor) {
      if (!sensor || this._history.has(sensor.id) || this._historyLoading.has(sensor.id) || !this._hass?.callApi) return;
      this._historyLoading.add(sensor.id);
      const start = new Date(Date.now() - 24 * 60 * 60 * 1000).toISOString();
      const end = new Date().toISOString();
      this._hass.callApi("GET", `history/period/${encodeURIComponent(start)}?end_time=${encodeURIComponent(end)}&filter_entity_id=${encodeURIComponent(sensor.id)}&minimal_response&no_attributes`)
        .then((response) => {
          const points = (Array.isArray(response) ? response.flat() : [])
            .map((entry) => ({ time: Number(new Date(entry.last_changed || entry.last_updated || 0)), value: Number(entry.state) }))
            .filter((entry) => Number.isFinite(entry.time) && Number.isFinite(entry.value));
          this._history.set(sensor.id, points);
        })
        .catch(() => {
          this._history.set(sensor.id, []);
        })
        .finally(() => {
          this._historyLoading.delete(sensor.id);
          this._sig = null;
          this._render();
        });
    }

    _sparkline(sensor) {
      this._loadHistory(sensor);
      const points = this._history.get(sensor.id) || [];
      if (points.length < 2) return `<span class="lc-sparkline lc-sparkline-loading" title="${esc(this._t().graph)}"></span>`;
      const width = 88;
      const height = 26;
      const values = points.map((point) => point.value);
      const min = Math.min(...values);
      const max = Math.max(...values);
      const span = max - min || 1;
      const coords = points.slice(-48).map((point, index, all) => {
        const x = all.length === 1 ? 0 : (index / (all.length - 1)) * width;
        const y = height - ((point.value - min) / span) * (height - 4) - 2;
        return `${x.toFixed(1)},${y.toFixed(1)}`;
      }).join(" ");
      return `<svg class="lc-sparkline" viewBox="0 0 ${width} ${height}" role="img" aria-label="${esc(this._t().graph)}" preserveAspectRatio="none"><polyline points="${coords}" fill="none" vector-effect="non-scaling-stroke"></polyline></svg>`;
    }

    _modalChart(sensor) {
      this._loadHistory(sensor);
      const points = this._history.get(sensor.id) || [];
      if (points.length < 2) return `<div class="lc-modal-chart-loading">${esc(this._t().graph)}</div>`;
      const width = 520;
      const height = 220;
      const left = 58;
      const right = 12;
      const top = 12;
      const bottom = 34;
      const chartWidth = width - left - right;
      const chartHeight = height - top - bottom;
      const values = points.map((point) => point.value);
      const rawMin = Math.min(...values);
      const rawMax = Math.max(...values);
      const span = rawMax - rawMin || 1;
      const pad = span * 0.08;
      const min = rawMin - pad;
      const max = rawMax + pad;
      const range = max - min || 1;
      const firstTime = points[0].time;
      const lastTime = points[points.length - 1].time;
      const timeSpan = lastTime - firstTime || 1;
      const coords = points.slice(-160).map((point) => {
        const x = left + ((point.time - firstTime) / timeSpan) * chartWidth;
        const y = top + ((max - point.value) / range) * chartHeight;
        return `${x.toFixed(1)},${y.toFixed(1)}`;
      }).join(" ");
      const grid = [0, 1, 2, 3, 4].map((index) => {
        const y = top + (index / 4) * chartHeight;
        const value = max - (index / 4) * range;
        return `<line x1="${left}" y1="${y}" x2="${width - right}" y2="${y}" class="lc-chart-grid"></line>
          <text x="${left - 8}" y="${y + 4}" text-anchor="end" class="lc-chart-label">${value.toFixed(sensor.kind === "temperature" ? 1 : 0)}</text>`;
      }).join("");
      const unit = sensor.state.attributes?.unit_of_measurement || "";
      const now = Date.now();
      const ticks = [0, 0.25, 0.5, 0.75, 1].map((ratio) => {
        const time = firstTime + timeSpan * ratio;
        const date = new Date(time);
        const label = timeSpan > 6 * 60 * 60 * 1000
          ? date.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })
          : date.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });
        const x = left + ratio * chartWidth;
        return `<text x="${x}" y="${height - 8}" text-anchor="${ratio === 0 ? "start" : ratio === 1 ? "end" : "middle"}" class="lc-chart-label">${esc(label)}</text>`;
      }).join("");
      return `<svg class="lc-modal-chart-svg" viewBox="0 0 ${width} ${height}" role="img" aria-label="${esc(this._t().graph)}" preserveAspectRatio="none">
        ${grid}
        ${ticks}
        <text x="${left}" y="8" class="lc-chart-unit">${esc(unit)}</text>
        <polyline points="${coords}" fill="none" vector-effect="non-scaling-stroke" class="lc-chart-line"></polyline>
      </svg>`;
    }

    _modalSensor(sensor) {
      const T = this._t();
      const c = this._config;
      const state = sensor.state;
      const name = this._name(sensor.id, state);
      const areaId = this._areaOf(sensor.id);
      const area = this._hass.areas?.[areaId]?.name || T.other_room;
      const kindLabel = sensor.kind === "temperature" ? T.temperature :
        sensor.kind === "humidity" ? T.humidity :
        sensor.kind === "pressure" ? T.pressure : T.battery;
      const alert = this._sensorAlert(sensor);
      const excluded = c.threshold_exclude?.includes(sensor.id);
      const status = excluded ? T.excluded : alert ? T.exceeded : c.threshold_exclude?.includes(sensor.id) ? T.excluded : T.normal;
      return `<section class="lc-modal-sensor">
        <div class="lc-modal-sensor-head"><span class="lc-icon"><ha-icon icon="${sensor.kind === "temperature" ? "mdi:thermometer" : sensor.kind === "humidity" ? "mdi:water-percent" : sensor.kind === "pressure" ? "mdi:gauge" : "mdi:battery"}"></ha-icon></span>
          <div><small>${esc(kindLabel)}</small><b>${esc(name)}</b></div><strong>${esc(this._value(sensor))}</strong></div>
        ${["temperature", "humidity", "pressure"].includes(sensor.kind) && c.show_temperature_graph ? `<div class="lc-modal-history"><div class="lc-modal-history-head"><b>${esc(kindLabel)}</b><span>${esc(T.graph)} · 24 h</span></div><div class="lc-modal-chart">${this._modalChart(sensor)}</div></div>` : ""}
        ${sensor.kind === "battery" ? `<div class="lc-modal-history"><span>${esc(T.battery)}</span><b>${esc(this._value(sensor))}</b></div>` : ""}
        <div class="lc-modal-grid">
          <div class="lc-modal-detail"><span>${esc(T.status)}</span><b class="${alert ? "lc-modal-bad" : excluded ? "lc-modal-muted" : "lc-modal-good"}">${esc(status)}</b></div>
          <div class="lc-modal-detail"><span>${esc(T.room)}</span><b>${esc(area)}</b></div>
        </div>
      </section>`;
    }

    _openModal(ids) {
      const idList = [...new Set(String(ids || "").split(",").map((id) => id.trim()).filter(Boolean))];
      if (!idList.length) return;
      let sensors = idList.map((id) => {
        const state = this._hass.states[id];
        if (!state) return null;
        const kind = this._sensorKind(id, state);
        return kind ? { id, kind, state } : null;
      }).filter(Boolean);
      if (this._config.combine_temperature_humidity && sensors.length > 1) {
        const temperature = sensors.find((sensor) => sensor.kind === "temperature");
        const humidity = sensors.find((sensor) => sensor.kind === "humidity");
        const pressure = sensors.find((sensor) => sensor.kind === "pressure");
        const battery = sensors.find((sensor) => sensor.kind === "battery");
        const main = temperature || humidity || pressure || battery;
        if (main) {
          const deviceId = this._deviceId(main);
          const grouped = deviceId
            ? sensors.filter((sensor) => this._deviceId(sensor) === deviceId)
            : sensors;
          sensors = grouped;
        }
      }
      if (!sensors.length) return;
      if (this._modal) this._modal.remove();
      const modal = document.createElement("div");
      this._modal = modal;
      modal.className = `lc-modal-backdrop ${this._themeClass()}`;
      const c = this._config;
      const T = this._t();
      const thresholdItems = [];
      if (c.show_temperature_alert) {
        thresholdItems.push(`<div class="lc-modal-detail"><span>${esc(T.temperature)}</span><b>${esc(c.temperature_low)}° — ${esc(c.temperature_high)}°</b></div>`);
      }
      if (c.show_humidity_alert) {
        thresholdItems.push(`<div class="lc-modal-detail"><span>${esc(T.humidity)}</span><b>${esc(c.humidity_low)}% — ${esc(c.humidity_high)}%</b></div>`);
        thresholdItems.push(`<div class="lc-modal-note">${esc(this._config.language === "en" ? "WHO indoor comfort reference: 30-50%" : "Repère OMS pour l'intérieur : 30-50 %")}</div>`);
      }
      if (c.show_battery_alert) {
        thresholdItems.push(`<div class="lc-modal-detail"><span>${esc(T.battery_low_alert)}</span><b>≤ ${esc(c.battery_low)}%</b></div>`);
      }
      const thresholdBlock = thresholdItems.length
        ? `<div class="lc-modal-thresholds"><h3>${esc(T.thresholds)}</h3>${thresholdItems.join("")}</div>`
        : "";
      modal.innerHTML = `<div class="lc-modal" role="dialog" aria-modal="true" aria-label="${esc(this._t().modal_title)}">
        <div class="lc-modal-header"><h2>${esc(this._t().modal_title)}</h2><button type="button" data-modal-close aria-label="${esc(this._t().close)}"><ha-icon icon="mdi:close"></ha-icon></button></div>
        <div class="lc-modal-content">${sensors.map((sensor) => this._modalSensor(sensor)).join("")}${thresholdBlock}</div>
      </div>`;
      this.shadowRoot.append(modal);
      modal.querySelector("[data-modal-close]").addEventListener("click", (event) => {
        event.stopPropagation();
        modal.remove();
        if (this._modal === modal) this._modal = null;
        this._sig = null;
        this._render();
      });
      modal.querySelector(".lc-modal").addEventListener("click", (event) => event.stopPropagation());
      modal.addEventListener("click", (event) => {
        if (event.target === modal) {
          modal.remove();
          if (this._modal === modal) this._modal = null;
          this._sig = null;
          this._render();
        }
      });
    }

    _render() {
      if (!this._config || !this._hass || !this.shadowRoot) return;
      if (this._modal?.isConnected) return;
      const T = this._t();
      const rooms = this._rooms();
      const ids = rooms.flatMap((r) => r.sensors.map((s) => s.id));
      const visibleStates = {};
      for (const id of ids) {
        const state = this._hass.states[id];
        if (!state) continue;
        const attrs = state.attributes || {};
        visibleStates[id] = [
          state.state,
          attrs.device_class,
          attrs.friendly_name,
          attrs.unit_of_measurement,
        ];
      }
      const sig = JSON.stringify([
        this._config,
        visibleStates,
        this._hass.themes?.darkMode,
        this._hass.locale?.language,
      ]);
      if (sig === this._sig) return;
      this._sig = sig;

      const head = this._config.show_header === false
        ? ""
        : `<header><div class="brand"><span class="logo"><ha-icon icon="${esc(this._config.icon || DEFAULTS.icon)}"></ha-icon></span>
          <div><div class="title">${esc(this._config.title || T.title)}</div></div></div></header>`;
      const body = !ids.length
        ? `<div class="empty"><b>${esc(T.none)}</b><span>${esc(T.none_hint)}</span></div>`
        : rooms.length === 1 ? this._room(rooms[0], true) : rooms.map((r) => this._room(r)).join("");

      const documentTop = window.scrollY || document.scrollingElement?.scrollTop || 0;
      const documentLeft = window.scrollX || document.scrollingElement?.scrollLeft || 0;
      const modalTop = this._modal?.querySelector?.(".lc-modal")?.scrollTop || 0;
      const scrollTargets = [];
      let target = this;
      while (target) {
        if (typeof target.scrollTop === "number" && target !== this) scrollTargets.push({ target, top: target.scrollTop, left: target.scrollLeft });
        target = target.parentElement;
      }

      this.shadowRoot.innerHTML = `${STYLE}<ha-card class="${this._themeClass()}">${head}<div class="lc-rooms">${body}</div></ha-card>`;
      this.shadowRoot.querySelectorAll("details.lc-room").forEach((details) => {
        details.addEventListener("toggle", () => {
          this._roomOpen.set(details.dataset.room, details.open);
        });
      });
      this.shadowRoot.querySelectorAll("[data-act=info]").forEach((el) => {
        el.addEventListener("click", () => {
          this._openModal(el.dataset.ids || el.dataset.id);
        });
      });

      requestAnimationFrame(() => {
        if (window.scrollY !== documentTop || window.scrollX !== documentLeft) {
          window.scrollTo(documentLeft, documentTop);
        }
        for (const scroll of scrollTargets) {
          scroll.target.scrollTop = scroll.top;
          scroll.target.scrollLeft = scroll.left;
        }
        if (this._modal?.isConnected) {
          const modal = this._modal.querySelector(".lc-modal");
          if (modal) modal.scrollTop = modalTop;
        }
      });
    }
  }

  const STYLE = `<style>
:host { --med-bg:#1a2434; --med-surface:#212d40; --med-line:#2f3d55; --med-text:#e7edf5; --med-muted:#8fa0b8;
  --med-accent:#1d93e3; --lc-warm:#f7c948; }
ha-card { display:block; background:var(--med-bg); color:var(--med-text); border:1px solid var(--med-line);
  border-radius:18px; overflow:hidden; padding-bottom:12px; container-type:inline-size; }
ha-card.light, .lc-modal-backdrop.light { --med-bg:#f4f6fa; --med-surface:#e8edf4; --med-line:#d3dbe6; --med-text:#1a2434;
  --med-muted:#5b6b82; --med-accent:#1673b8; --lc-warm:#b37a00; }
ha-card.th-ha, .lc-modal-backdrop.th-ha { --med-bg:var(--ha-card-background,var(--card-background-color)); --med-surface:color-mix(in srgb,var(--primary-text-color,#000) 6%,transparent);
  --med-line:var(--divider-color,rgba(127,127,127,.25)); --med-text:var(--primary-text-color); --med-muted:var(--secondary-text-color);
  --med-accent:var(--primary-color); --lc-warm:var(--primary-color); border-radius:var(--ha-card-border-radius,12px); }
header { display:flex; align-items:center; gap:12px; padding:14px 16px 8px; }
.brand { display:flex; align-items:center; gap:10px; }.logo { display:grid; place-items:center; width:38px; height:38px;
  border-radius:11px; background:var(--med-surface); }.logo ha-icon { --mdc-icon-size:22px; color:var(--lc-warm); }
.title { font-size:1.12rem; font-weight:700; }.lc-rooms { display:flex; flex-direction:column; gap:10px; padding:0 12px; }
.lc-room { border:1px solid var(--med-line); border-radius:14px; padding:8px; }.lc-rh { display:flex; align-items:center;
  gap:8px; padding:2px 4px 8px; cursor:pointer; list-style:none; }.lc-rh::-webkit-details-marker { display:none; }
.lc-rh-name { display:flex; flex:1; align-items:center; gap:8px; min-width:0; }.lc-rh ha-icon { --mdc-icon-size:18px; color:var(--med-muted); }
.lc-rh b { font-size:.92rem; }.lc-rh-count { min-width:24px; height:24px; display:grid; place-items:center; border-radius:999px;
  background:var(--med-surface); color:var(--med-muted); font-size:.78rem; }.lc-room:not([open]) .lc-rh-chevron { transform:rotate(-90deg); }
.lc-rh-chevron { transition:transform .15s ease; }.lc-room:not([open]) .lc-list,
.lc-room:not([open]) .lc-grid { display:none; }
.lc-list { display:grid; grid-template-columns:1fr; gap:6px; }@container (min-width:560px){.lc-list{grid-template-columns:1fr 1fr}}
.lc-row { width:100%; display:flex; align-items:center; gap:10px; min-width:0; border:1px solid transparent;
  border-radius:12px; background:var(--med-surface); color:var(--med-text); padding:8px 10px; cursor:pointer; }
.lc-row:hover { border-color:var(--med-accent); }.lc-row.na { opacity:.55; }.lc-icon { width:38px; height:38px; display:grid;
  place-items:center; border-radius:50%; background:color-mix(in srgb,var(--med-text) 8%,transparent); }.lc-icon ha-icon {
  --mdc-icon-size:21px; color:var(--lc-warm); }.lc-name { flex:1; min-width:0; display:flex; flex-direction:column; text-align:left;
  }.lc-name b { width:100%; overflow:visible; white-space:normal; overflow-wrap:anywhere; line-height:1.15; }.lc-name small { color:var(--med-muted); }
.lc-row strong { font-size:1rem; font-variant-numeric:tabular-nums; }.lc-grid { display:grid;
  grid-template-columns:repeat(auto-fill,minmax(118px,1fr)); gap:8px; }.lc-sensor { min-height:96px; display:flex;
  flex-direction:column; align-items:center; justify-content:center; gap:5px; border:1px solid var(--med-line);
  border-radius:14px; background:var(--med-surface); color:var(--med-text); padding:10px 8px; cursor:pointer; }
.lc-sensor:hover { border-color:var(--med-accent); }.lc-sensor ha-icon { --mdc-icon-size:26px; color:var(--lc-warm); }
.lc-sensor b { max-width:100%; overflow:visible; text-overflow:clip; white-space:normal; overflow-wrap:anywhere; line-height:1.15; text-align:center; font-size:.84rem; }
.lc-sensor strong { font-size:1.1rem; }.lc-label { font-size:.72rem; color:var(--med-muted); }.lc-sensor.na { opacity:.55; }
.lc-values { display:flex; flex-direction:column; align-items:flex-end; gap:2px; }.lc-alert { border-color:#e53935 !important;
  box-shadow:0 0 0 1px color-mix(in srgb,#e53935 35%,transparent); }.lc-alert-label { color:#ff6659; font-weight:700;
  text-align:center; }.lc-combined { min-height:150px; }  .lc-combined-name { width:100%; max-width:none; display:block; text-align:center; }
.lc-combined-value { display:grid; grid-template-columns:auto auto; align-items:center; gap:4px 6px; }
.lc-combined-value ha-icon { --mdc-icon-size:18px; grid-row:1 / 3; color:var(--lc-warm); }
.lc-combined-value small { color:var(--med-muted); }.lc-combined-value strong { grid-column:2; }
.lc-combined-row { flex-direction:column; align-items:stretch; gap:6px; }
.lc-combined-head { width:100%; display:flex; align-items:center; gap:8px; }
.lc-combined-head .lc-name { flex:1; width:auto; }
.lc-combined-head .lc-icon { flex:0 0 38px; }
.lc-combined-values { width:100%; display:flex; align-items:center; justify-content:space-between; gap:10px; }
.lc-combined-values span { display:flex; flex-direction:column; align-items:center; }
.lc-combined-values small { color:var(--med-muted); }.lc-battery-alert { display:flex; align-items:center; gap:4px;
  color:#ff6659; font-weight:700; }.lc-battery-alert ha-icon { --mdc-icon-size:16px; }
.lc-sparkline { display:block; width:88px; height:26px; stroke:var(--med-accent); stroke-width:2; }
.lc-sparkline-loading { border-bottom:1px dashed var(--med-muted); opacity:.5; }
.lc-sensor-history { display:flex; width:100%; min-height:26px; align-items:center; justify-content:center; }
.lc-sensor-history .lc-sparkline { width:min(88px,100%); }
.lc-row .lc-sensor-history { width:88px; flex:0 0 88px; }
.lc-modal-backdrop { position:fixed; z-index:9999; inset:0; display:grid; place-items:center; padding:18px;
  background:rgba(0,0,0,.55); backdrop-filter:blur(4px); }
.lc-modal { width:min(560px,100%); max-height:min(720px,calc(100vh - 36px)); overflow:auto;
  border:1px solid var(--med-line); border-radius:18px; background:var(--med-bg); color:var(--med-text);
  box-shadow:0 18px 50px rgba(0,0,0,.35); }
.lc-modal-header { display:flex; align-items:center; justify-content:space-between; padding:14px 16px;
  border-bottom:1px solid var(--med-line); }.lc-modal-header h2 { margin:0; font-size:1.1rem; }
.lc-modal-header button { width:36px; height:36px; display:grid; place-items:center; border:0; border-radius:50%;
  background:var(--med-surface); color:var(--med-text); cursor:pointer; }
.lc-modal-content { display:flex; flex-direction:column; gap:10px; padding:12px; }
.lc-modal-sensor { border:1px solid var(--med-line); border-radius:14px; background:var(--med-surface); overflow:hidden; }
.lc-modal-sensor-head { display:grid; grid-template-columns:38px minmax(0,1fr) auto; align-items:center; gap:10px; padding:12px; border-bottom:1px solid var(--med-line); }
.lc-modal-sensor-head div { display:flex; flex:1; flex-direction:column; min-width:0; }
.lc-modal-sensor-head div b { overflow:visible; text-overflow:clip; white-space:normal; overflow-wrap:anywhere; line-height:1.18; }.lc-modal-sensor-head small,
.lc-modal-detail span { color:var(--med-muted); }.lc-modal-sensor-head strong { font-size:1.15rem; }
.lc-modal-history { display:flex; align-items:center; justify-content:space-between; gap:12px; padding:10px 12px;
  border-bottom:1px solid var(--med-line); color:var(--med-muted); }
.lc-modal-history .lc-sparkline { width:180px; height:42px; }
.lc-modal-history { display:block; }
.lc-modal-history-head { display:flex; align-items:center; justify-content:space-between; margin-bottom:8px; color:var(--med-muted); }
.lc-modal-history-head b { color:var(--med-text); }
.lc-modal-chart { width:100%; height:220px; }
.lc-modal-chart-svg { display:block; width:100%; height:220px; overflow:visible; }
.lc-chart-grid { stroke:var(--med-line); stroke-width:1; vector-effect:non-scaling-stroke; }
.lc-chart-label,.lc-chart-unit { fill:var(--med-muted); font-size:12px; }
.lc-chart-line { stroke:var(--med-accent); stroke-width:2; }
.lc-modal-chart-loading { height:220px; display:grid; place-items:center; color:var(--med-muted); }
.lc-modal-grid { display:grid; grid-template-columns:1fr 1fr; }.lc-modal-detail { display:flex; flex-direction:column;
  gap:3px; min-width:0; padding:10px 12px; }.lc-modal-detail b { overflow-wrap:anywhere; }
.lc-modal-thresholds { display:grid; grid-template-columns:1fr 1fr; border-top:1px solid var(--med-line); }
.lc-modal-thresholds h3 { grid-column:1/-1; margin:0; padding:10px 12px 4px; font-size:.82rem; color:var(--med-muted); }
.lc-modal-note { grid-column:1/-1; padding:4px 12px 10px; color:var(--med-muted); font-size:.78rem; }
.lc-modal-bad { color:#ff6659; }.lc-modal-good { color:#45d483; }.lc-modal-muted { color:var(--med-muted); }
@media(max-width:520px){.lc-modal-grid,.lc-modal-thresholds{grid-template-columns:1fr}.lc-modal-sensor-head{grid-template-columns:38px minmax(0,1fr) auto}}
.lc-modal-thresholds h3{grid-column:1/-1}
.empty { display:flex; flex-direction:column; gap:6px; padding:8px 4px 4px; }.empty span { color:var(--med-muted); }
</style>`;

  if (!customElements.get("sensors-card-editor")) customElements.define("sensors-card-editor", SensorsCardEditor);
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
