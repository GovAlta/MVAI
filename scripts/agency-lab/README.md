# goa-agency lab

Fast checks for the goa-agency kit, with no narration or service needed.

- `node lab.mjs <spec.json> --out sheet.jpg [--theme agency-dark] [--only type,type] [--at 0.1,0.5,0.95]`: compiles a spec (silent,
  placeholder word timings), serves the live engine, writes a contact sheet. `--serve` prints the film URL; `--video out.mp4` renders it.
- `node overflow.mjs <spec.json> [--theme agency-dark]`: flags any text that starts inside a card or rounded box but runs out of it,
  at each scene's settled time. Run it on `../../examples/kits/goa-agency/*.json` and on `longwords.json` (every short label replaced
  by long unbreakable words) after any layout change; it must print "no overflow found".
- `node validate.mjs <spec.json>`: validates a spec against app/schemas/kits/goa-agency.schema.json.
