// Renders the greenhouse cards with a mock greenhouse and saves the README screenshots:
// greenhouse-good, greenhouse-warm, greenhouse-too_hot, greenhouse-cold, greenhouse-dry, greenhouse-watering,
// greenhouse-narrow, greenhouse-mini-good, greenhouse-mini-dry, greenhouse-mini-zoom (each with its -dark twin).
// Usage: npm install && npm run build && node scripts/screenshots/greenhouse.mjs
import { pair, shoot } from "./harness.mjs";
import { pageScript, setup } from "./mock.mjs";

// Stills: animations: false stills the watering drops, so a capture only changes when the card does.
const still = (file, s) => pair(file, { ...s, config: { animations: false, ...s.config } });
const scenes = ["good", "warm", "too_hot", "cold", "dry", "watering"].flatMap((scene) => still(scene, { scene }));
await shoot({ prefix: "greenhouse", tag: "greenhouse-card", shots: [...scenes, ...still("narrow", { scene: "good", width: 300 })], setup, ws: pageScript() });
await shoot({
  prefix: "greenhouse-mini",
  tag: "greenhouse-mini-card",
  shots: [...still("good", { scene: "good" }), ...still("dry", { scene: "dry" }), ...still("zoom", { scene: "good", open: ".zoom" })],
  setup,
  ws: pageScript(),
});
