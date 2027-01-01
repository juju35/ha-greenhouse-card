# ha-greenhouse-card

<!-- ha-marketplace:exclude-start -->
[![Marketplace](https://img.shields.io/badge/Marketplace-Custom-41BDF5.svg)](https://www.home-assistant.io/integrations/marketplace/)
[![HACS Validation](https://github.com/juju35/ha-greenhouse-card/actions/workflows/hacs.yml/badge.svg)](https://github.com/juju35/ha-greenhouse-card/actions/workflows/hacs.yml)
[![Validate](https://github.com/juju35/ha-greenhouse-card/actions/workflows/validate.yml/badge.svg)](https://github.com/juju35/ha-greenhouse-card/actions/workflows/validate.yml)
[![Lint](https://github.com/juju35/ha-greenhouse-card/actions/workflows/lint.yml/badge.svg)](https://github.com/juju35/ha-greenhouse-card/actions/workflows/lint.yml)
[![Release](https://img.shields.io/github/v/release/juju35/ha-greenhouse-card)](https://github.com/juju35/ha-greenhouse-card/releases/latest)
[![License: MIT](https://img.shields.io/badge/License-MIT-yellow.svg)](https://github.com/juju35/ha-greenhouse-card/blob/main/LICENSE)
[![Buy Me a Coffee](https://img.shields.io/badge/Buy%20Me%20a%20Coffee-FFDD00?logo=buymeacoffee&logoColor=black)](https://buymeacoffee.com/julienstep9)
<!-- ha-marketplace:exclude-end -->

<p align="center"><img src="https://raw.githubusercontent.com/juju35/ha-greenhouse-card/main/images/icon.svg" alt="Greenhouse Card" width="120"></p>

<p align="center">💛 <b>Free and open source.</b> Support my work with a coffee or a <a href="https://github.com/juju35/ha-greenhouse-card">star on GitHub ⭐</a><br>
<a href="https://buymeacoffee.com/julienstep9"><img src="https://cdn.buymeacoffee.com/buttons/v2/default-yellow.png" alt="Buy Me a Coffee" height="36"></a></p>

<p align="center">
  <a href="https://www.home-assistant.io/integrations/zha/"><img src="https://raw.githubusercontent.com/juju35/ha-greenhouse-card/main/images/zha.png" alt="ZHA" height="48"></a>&nbsp;&nbsp;
  <a href="https://www.home-assistant.io/integrations/esphome/"><img src="https://raw.githubusercontent.com/juju35/ha-greenhouse-card/main/images/esphome.png" alt="ESPHome" height="48"></a>&nbsp;&nbsp;
  <a href="https://www.home-assistant.io/integrations/xiaomi_ble/"><img src="https://raw.githubusercontent.com/juju35/ha-greenhouse-card/main/images/xiaomi.png" alt="Xiaomi BLE" height="48"></a>&nbsp;&nbsp;
  <a href="https://www.home-assistant.io/integrations/shelly/"><img src="https://raw.githubusercontent.com/juju35/ha-greenhouse-card/main/images/shelly.png" alt="Shelly" height="48"></a>
</p>

An illustrated Lovelace card for a **greenhouse**: temperature, humidity, soil moisture and light against the ideal range of the crops you grow, the last 24 hours of temperature, the roof vent and the watering — under the greenhouse drawn as it is, its vent opened to its position.

[![Open your Home Assistant instance and open a repository inside the Marketplace.](https://my.home-assistant.io/badges/hacs_repository.svg)](https://my.home-assistant.io/redirect/marketplace_repository/?owner=juju35&repository=ha-greenhouse-card&category=plugin)

| Card | Type | What it shows |
|---|---|---|
| [Greenhouse](#screenshots) | `custom:greenhouse-card` | Each measure on its track with the ideal range in green, the last 24 hours of temperature, the Water now and Vent buttons and the next watering, under the illustrated greenhouse. |
| [Greenhouse mini](#greenhouse-mini) | `custom:greenhouse-mini-card` | The illustrated header alone with the temperature, humidity and soil moisture as chips, and a zoom to the full card. |

| Good | Too hot |
|---|---|
| <img src="https://raw.githubusercontent.com/juju35/ha-greenhouse-card/main/screenshots/greenhouse-good.png" alt="Good" width="400"> | <img src="https://raw.githubusercontent.com/juju35/ha-greenhouse-card/main/screenshots/greenhouse-too_hot.png" alt="Too hot" width="400"> |

## Features

- **Growing conditions**: temperature, humidity, soil moisture and light, each on a track with its ideal range in green and the reading as a marker — green in range, amber a little out, red when far too hot, cyan when far too cold
- **Crop profiles** (`profile`): vegetables, seedlings, tropical plants, cacti and succulents, each with its ideal ranges; every range can be set in YAML (`ranges`)
- **Status**: good, warm (over the ideal temperature), too hot (5 °C over it), cold (under it), dry soil (under the ideal moisture) — the badge's icon and colour and the pill follow it
- **Last 24 hours** of temperature: the hourly means of the recorder, the line and the area under it, with the day's low and high
- **Roof vent**: its state and position in the subtitle (*Vents 30 % open*), drawn opened to that position in the header; the **Vent** button opens or closes it (a cover, a valve, a fan or a switch)
- **Watering**: **Water now** starts it (a switch, a valve or a script), *Watering…* stops it; the **next watering** (a timestamp sensor or a date and time helper)
- **Found by itself**: give the greenhouse's `area` and its sensors are found by their device class, the vent and the watering by their name; or name each entity
- **Illustrated header**: a gable greenhouse in aluminium and glass, benches, pots and tomato plants that droop and yellow when the soil is dry, a thermometer and a water butt; drops fall from the pipe while watering; the dark theme turns it to night
- **Mini card**: the header alone with the readings as chips; its zoom button opens the full card in place
- **Tap a reading** to open the sensor's history
- Visual editor for both cards, light and dark themes, 22 languages, no external dependency

## Supported integrations

Any temperature, humidity, moisture or illuminance sensor works, with any cover, valve, fan, switch or script. Among the integrations that expose them:

| | Integration | What the cards show |
|:---:|---|---|
| <img src="https://raw.githubusercontent.com/juju35/ha-greenhouse-card/main/images/zha.png" alt="ZHA" width="16"> | [ZHA](https://www.home-assistant.io/integrations/zha/) (built in) | Zigbee temperature, humidity, soil moisture and light sensors, valves and plugs, also through Zigbee2MQTT |
| <img src="https://raw.githubusercontent.com/juju35/ha-greenhouse-card/main/images/esphome.png" alt="ESPHome" width="16"> | [ESPHome](https://www.home-assistant.io/integrations/esphome/) (built in) | DIY sensors (capacitive soil probes, BH1750 light, BME280), vent actuators and watering relays |
| <img src="https://raw.githubusercontent.com/juju35/ha-greenhouse-card/main/images/xiaomi.png" alt="Xiaomi BLE" width="16"> | [Xiaomi BLE](https://www.home-assistant.io/integrations/xiaomi_ble/) (built in) | Mi Flora / HHCC plant sensors: soil moisture, temperature, light |
| <img src="https://raw.githubusercontent.com/juju35/ha-greenhouse-card/main/images/shelly.png" alt="Shelly" width="16"> | [Shelly](https://www.home-assistant.io/integrations/shelly/) (built in) | Relays for the watering pump or valve, cover controllers for a motorised vent |

## Prerequisites

- Home Assistant 2024.8 or later
- At least one sensor in the greenhouse (temperature, humidity, soil moisture or light); for the 24-hour curve, a temperature sensor with a `state_class` so the recorder keeps its statistics

<!-- ha-marketplace:exclude-start -->
## Installation

### Via the Marketplace (recommended)

Click the button below to add the repository directly:

[![Add to the Marketplace](https://my.home-assistant.io/badges/hacs_repository.svg)](https://my.home-assistant.io/redirect/marketplace_repository/?owner=juju35&repository=ha-greenhouse-card&category=plugin)

Then click **Install** and restart Home Assistant.

Or manually:

1. Open **Settings → Marketplace → Add from link** (top right; this needs a GitHub account connected)
2. Add `https://github.com/juju35/ha-greenhouse-card` — Type: **Dashboard**
3. Open **Greenhouse Card** and click **Install**
4. Clear your browser cache and refresh

The Marketplace registers the dashboard resource for you: `/local/community/ha-greenhouse-card/ha-greenhouse-card.js`.

### Manual

1. Download `ha-greenhouse-card.js` and the `ha-greenhouse-card.i18n.*.js` translation files from the [latest release](https://github.com/juju35/ha-greenhouse-card/releases/latest)
2. Copy them all to `/config/www/` (without the translation files, the cards show in English)
3. Go to **Settings → Dashboards → Resources** → Add resource:
   - URL: `/local/ha-greenhouse-card.js`
   - Type: **JavaScript Module**
4. Clear your browser cache and refresh
<!-- ha-marketplace:exclude-end -->

## Configuration

Every option is in the visual editor, except `ranges`. In YAML:

```yaml
type: custom:greenhouse-card
area: greenhouse
```

```yaml
# Every entity named, tropical plants, a watering script of 12 minutes
type: custom:greenhouse-card
title: Tropical house
profile: tropical
temperature: sensor.greenhouse_temperature
humidity: sensor.greenhouse_humidity
soil_moisture: sensor.mi_flora_moisture
illuminance: sensor.mi_flora_illuminance
vent: cover.greenhouse_roof_vent
watering: script.water_the_greenhouse
next_watering: sensor.greenhouse_next_watering
```

```yaml
# Your own ideal ranges (temperature in the sensor's unit, %, %, lx), over the profile's
type: custom:greenhouse-card
area: greenhouse
ranges:
  temperature: [16, 24]
  soil_moisture: [40, 65]
```

```yaml
# Two lines on a phone dashboard
type: custom:greenhouse-mini-card
area: greenhouse
```

| Option | Type | Default | Description |
|---|---|---|---|
| `area` | string | | The greenhouse's area: its sensors are found by their device class, the vent and the watering by their name |
| `title` | string | `Greenhouse` | Card title |
| `show_title` | boolean | `true` | Both: show the title |
| `show_subtitle` | boolean | `true` | Both: the vent's state under the title |
| `navigation_path` | string | | Both: a tap on the header opens this dashboard path |
| `profile` | string | `vegetables` | Both: `vegetables`, `seedlings`, `tropical` or `succulents`, the ideal ranges |
| `ranges` | object | | YAML only. Your own ranges, over the profile's: `temperature`, `humidity`, `soil_moisture`, `illuminance`, each `[min, max]` (the temperature in the sensor's unit, °C or °F) |
| `temperature` | string | found in `area` | Both: the temperature sensor |
| `humidity` | string | found in `area` | Both: the humidity sensor |
| `soil_moisture` | string | found in `area` | Both: the soil moisture sensor |
| `illuminance` | string | found in `area` | Both: the light sensor (lx) |
| `vent` | string | found in `area` | Both: the roof vent — a cover (its position shown), a valve, a fan or a switch |
| `watering` | string | found in `area` | Both: the watering — a switch, a valve or a script, started by Water now |
| `next_watering` | string | | Both: a timestamp sensor or a date and time helper |
| `show_history` | boolean | `true` | Both: the last 24 hours of temperature |
| `illustration` | boolean | `true` | Both: the illustrated header (`false`: the classic header) |
| `illustration_theme` | string | `auto` | Both: `auto` (follows the Home Assistant theme: night with a dark theme, day with a light theme), `day` or `night` |
| `animations` | boolean | `true` | Both: the watering drops fall. `false` stops everything that moves in this card, its transitions too |
| `zoom` | boolean | `true` | Mini card: the zoom button |
| `language` | string | Home Assistant's | Advanced: one of the [languages](#translations) |

## Screenshots

| Good | Warm, vents wide open | Too hot |
|---|---|---|
| <img src="https://raw.githubusercontent.com/juju35/ha-greenhouse-card/main/screenshots/greenhouse-good.png" alt="Good" width="400"> | <img src="https://raw.githubusercontent.com/juju35/ha-greenhouse-card/main/screenshots/greenhouse-warm.png" alt="Warm, vents wide open" width="400"> | <img src="https://raw.githubusercontent.com/juju35/ha-greenhouse-card/main/screenshots/greenhouse-too_hot.png" alt="Too hot" width="400"> |
| <img src="https://raw.githubusercontent.com/juju35/ha-greenhouse-card/main/screenshots/greenhouse-good-dark.png" alt="Good, dark" width="400"> | <img src="https://raw.githubusercontent.com/juju35/ha-greenhouse-card/main/screenshots/greenhouse-warm-dark.png" alt="Warm, vents wide open, dark" width="400"> | <img src="https://raw.githubusercontent.com/juju35/ha-greenhouse-card/main/screenshots/greenhouse-too_hot-dark.png" alt="Too hot, dark" width="400"> |

| Cold, vents closed | Dry soil | Watering |
|---|---|---|
| <img src="https://raw.githubusercontent.com/juju35/ha-greenhouse-card/main/screenshots/greenhouse-cold.png" alt="Cold, vents closed" width="400"> | <img src="https://raw.githubusercontent.com/juju35/ha-greenhouse-card/main/screenshots/greenhouse-dry.png" alt="Dry soil" width="400"> | <img src="https://raw.githubusercontent.com/juju35/ha-greenhouse-card/main/screenshots/greenhouse-watering.png" alt="Watering" width="400"> |
| <img src="https://raw.githubusercontent.com/juju35/ha-greenhouse-card/main/screenshots/greenhouse-cold-dark.png" alt="Cold, vents closed, dark" width="400"> | <img src="https://raw.githubusercontent.com/juju35/ha-greenhouse-card/main/screenshots/greenhouse-dry-dark.png" alt="Dry soil, dark" width="400"> | <img src="https://raw.githubusercontent.com/juju35/ha-greenhouse-card/main/screenshots/greenhouse-watering-dark.png" alt="Watering, dark" width="400"> |

| Narrow |
|---|
| <img src="https://raw.githubusercontent.com/juju35/ha-greenhouse-card/main/screenshots/greenhouse-narrow.png" alt="Narrow" width="300"> |
| <img src="https://raw.githubusercontent.com/juju35/ha-greenhouse-card/main/screenshots/greenhouse-narrow-dark.png" alt="Narrow, dark" width="300"> |

**Watering animation**: drops fall from the pipe under the ridge while the watering is on (still with `animations: false`, or when the system asks for reduced motion).

| Light | Dark |
|---|---|
| <img src="https://raw.githubusercontent.com/juju35/ha-greenhouse-card/main/screenshots/greenhouse-watering.gif" alt="Watering animation" width="400"> | <img src="https://raw.githubusercontent.com/juju35/ha-greenhouse-card/main/screenshots/greenhouse-watering-dark.gif" alt="Watering animation, dark" width="400"> |

### Greenhouse mini

| Mini, good | Mini, dry soil | Mini, zoomed in |
|---|---|---|
| <img src="https://raw.githubusercontent.com/juju35/ha-greenhouse-card/main/screenshots/greenhouse-mini-good.png" alt="Mini, good" width="380"> | <img src="https://raw.githubusercontent.com/juju35/ha-greenhouse-card/main/screenshots/greenhouse-mini-dry.png" alt="Mini, dry soil" width="380"> | <img src="https://raw.githubusercontent.com/juju35/ha-greenhouse-card/main/screenshots/greenhouse-mini-zoom.png" alt="Mini, zoomed in" width="380"> |
| <img src="https://raw.githubusercontent.com/juju35/ha-greenhouse-card/main/screenshots/greenhouse-mini-good-dark.png" alt="Mini, good, dark" width="380"> | <img src="https://raw.githubusercontent.com/juju35/ha-greenhouse-card/main/screenshots/greenhouse-mini-dry-dark.png" alt="Mini, dry soil, dark" width="380"> | <img src="https://raw.githubusercontent.com/juju35/ha-greenhouse-card/main/screenshots/greenhouse-mini-zoom-dark.png" alt="Mini, zoomed in, dark" width="380"> |

## How it works

- **Entities**: each role is the entity you name, else the one found in `area` (its own area or its device's): sensors by their device class (`temperature`, `humidity`, `moisture`, `illuminance`), the vent by a name such as *vent*, *window*, *roof* (a cover, fan, switch or valve), the watering by a name such as *water*, *irrigation*, *pump* (a switch, valve or script); without `area`, the entities whose id or name says *greenhouse*. Hidden and diagnostic entities are left out
- **Ideal ranges**: the profile's, or your own `ranges`; a reading out of its range by more than 5 °C (temperature) or half the range (the others) is far out
- **24 hours**: the recorder's hourly means of the temperature (`recorder/statistics_during_period`, period `hour`), fetched at first, every hour and for a new sensor
- **Vent**: open when the cover is open or its position is above 0, a switch, fan or valve when on; the button calls `cover.open_cover` / `close_cover`, `valve.open_valve` / `close_valve`, or turns the switch or fan on and off
- **Watering**: on while the switch, valve or script is on; Water now calls `script.turn_on`, `valve.open_valve` or `homeassistant.turn_on`, and stops it the same way
- **Refresh**: the card redraws on each change of its entities

## Development

```bash
npm install
npm run build        # stamps the version of package.json into dist/ha-greenhouse-card.js
npm run check        # builds and checks the bundle (run in CI)
npm test             # unit tests
npm run screenshots  # renders the cards with a mock greenhouse into screenshots/ (and the GIFs, needs ffmpeg)
```

The source is split into ES modules under `src/shared/` (entry `src/shared/index.js`) and the card in `src/greenhouse-card.js`; `npm run build` assembles them (`scripts/bundle.mjs`) into the single file the Marketplace serves. The **Screenshots** workflow renders the captures on each pull request and commits them to its branch.

`dist/` is not committed: `npm run build` creates it locally, CI builds it on every push, and the release workflow attaches the built files to the release, which is where the Marketplace installs them from.

### Releasing

1. Bump `version` in `package.json` and run `npm install` so that `package-lock.json` follows
2. Add a `## <version> - <date>` section at the top of [CHANGELOG.md](https://github.com/juju35/ha-greenhouse-card/blob/main/CHANGELOG.md)
3. Merge to `main`, then run the **Release** workflow by hand (`gh workflow run release.yml`): it builds the card, creates the tag and the GitHub release with the changelog sections as notes, and attaches `ha-greenhouse-card.js` and its translation files

## Translations

The cards follow the language of Home Assistant. Currently supported:

| Language | Code |
|---|---|
| Français | `fr` |
| English | `en` |
| Deutsch | `de` |
| Español | `es` |
| Српски | `sr` |
| Srpski (latinica) | `sr-Latn` |
| Italiano | `it` |
| Nederlands | `nl` |
| Português (Portugal) | `pt` |
| Polski | `pl` |
| Română | `ro` |
| Dansk | `da` |
| Svenska | `sv` |
| Български | `bg` |
| Русский | `ru` |
| Українська | `uk` |
| Magyar | `hu` |
| Slovenčina | `sk` |
| Čeština | `cs` |
| Slovenščina | `sl` |
| Latviešu | `lv` |
| Ελληνικά | `el` |

Contributions for additional languages are welcome!

## License

[MIT](https://github.com/juju35/ha-greenhouse-card/blob/main/LICENSE)

## Support

If you find this project useful, you can support its development:

<a href="https://buymeacoffee.com/julienstep9"><img src="https://cdn.buymeacoffee.com/buttons/v2/default-yellow.png" alt="Buy Me a Coffee" height="50"></a>
