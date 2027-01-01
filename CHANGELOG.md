# Changelog

## 1.0.4 - 2027-01-01

### Fixes
- **`animations: false`** stops everything that moves in the card: its transitions too, and what still moved outside the illustrated header. Its states and its buttons stay.

### Performance
- The JavaScript files of the release are minified: they are about a quarter smaller, so dashboards download and read them faster. Nothing else changes.

## 1.0.3 - 2026-12-27

### Fixes
- With the classic header (`illustration: false`), a page scrolled to its end no longer moves up when the card is drawn again.
- When a value changes, the card is updated in place instead of being written again: hover, focus, scroll and animations are kept.

## 1.0.2 - 2026-12-27

### Performance
- The card is no longer written again when an update changes nothing it shows, such as a sensor's last decimals.

## 1.0.1 - 2026-12-26

### Fixes
- The dashboard no longer jumps back up when the card is drawn again.

## 1.0.0 - 2026-12-20

### Features
- **Greenhouse card** (`custom:greenhouse-card`): temperature, humidity, soil moisture and light, each on a track with the **ideal range** of your crops in green and the reading as a marker (green in range, amber a little out, red far too hot, cyan far too cold); **crop profiles** (vegetables, seedlings, tropical plants, cacti and succulents) and your own `ranges` in YAML; °C and °F sensors; the **last 24 hours** of temperature from the recorder; the **roof vent** (its position in the subtitle and in the header) and **watering** (Water now, Watering… to stop it, the next watering) with their buttons; the status — good, warm, too hot, cold, dry soil — on the badge and the pill.
- **Illustrated header**: a gable greenhouse in aluminium and glass whose roof vent opens to its position, tomato plants that droop when the soil is dry, drops while watering, day and night with the Home Assistant theme.
- **Greenhouse mini card** (`custom:greenhouse-mini-card`): the header alone with the temperature, humidity and soil moisture as chips, and a zoom to the full card.
- Entities found by themselves in the greenhouse's `area`, visual editor for both cards, light and dark themes, 22 languages.
