# goa-agency structure family

Scenes about structures, systems and relationships for the Agency 2026 kit (`engine/kits/goa-agency-structure.js`, schema `app/schemas/kits/goa-agency.structure.json`). Connections are always traces with ring pads and travelling pulses; nodes are flat tiles, cards and circles. Content screens have a clean board (no edge circuit art) and keep inside y 150..950 under the Agency banner and logo.

Every type also takes the common fields: `type`, `narration`, `duration`, `hold`, `id`, `label`, `ground`, `accent`, `transition`, `traces`, `chapter`, `highlight`, `logo`, `rail`, `chrome`, plus `kicker`, `headline` and `headlineCue`.

**Cue rule.** A `cue` is an exact phrase from the scene's narration (`"word#2"` = 2nd occurrence) or seconds from the scene start. Items without a cue spread evenly across the narration. Nothing is invented: missing optional fields do not draw; text that will not fit shrinks, wraps, then is ellipsized with a note in `window.__kitWarnings`.

## architecture

A stack of layers: who uses what, built on what. Layers land bottom-up; three vertical traces in each gap carry signals between neighbours.

**Use it for:** Explaining a platform, a technology stack or a service model in layers.

| Field | Type | Meaning | Cue rule |
|---|---|---|---|
| `layers` | array | Layers, listed top first (e.g. people, apps, platform, data, infrastructure) | |
| `layers[].label` | string | Layer name | |
| `layers[].sub` | string | One short line under the name | |
| `layers[].icon` | string | Lucide icon name (e.g. "shield-check") | |
| `layers[].cue` | phrase or seconds | When this layer lands | exact phrase / `word#2` / seconds |
| `layers[].components` | array | Up to 5 component chips | |
| `layers[].components[].label` | string | Component name | |
| `layers[].components[].icon` | string | Lucide icon name (e.g. "shield-check") | |
| `direction` | up \| down \| both | Which way the signals travel between layers (default up) | |
| `focus` | string | Label of one layer to emphasise; the others dim | |
| `focusCue` | phrase or seconds | When the focus starts | exact phrase / `word#2` / seconds |

**Limits:** Layers 1-6 (3-6 reads best), components 1-5 per layer. Layer label 1 line, sub 1-2 lines, component label 1 line (28 down to 24 px, then ellipsized with a warning).

```json
{
  "type": "architecture",
  "id": "arch",
  "duration": 7,
  "label": "Stack",
  "kicker": "How it fits together",
  "headline": "One platform under every service",
  "highlight": ["platform"],
  "narration": "Infrastructure sits at the bottom. Data flows up into the platform. Apps are built on top, and people use the apps.",
  "focus": "Platform",
  "focusCue": "platform",
  "layers": [{"label": "People", "sub": "Albertans and staff", "icon": "users", "cue": "people", "components": [{"label": "Albertans", "icon": "user"}, {"label": "Caseworkers", "icon": "briefcase"}, {"label": "Partners", "icon": "handshake"}]}, {"label": "Apps", "sub": "Built once, reused", "icon": "app-window", "cue": "Apps", "components": ["Permits", "Benefits", "Licensing", "Health cards", "Grants"]}, {"label": "Platform", "sub": "Shared services", "icon": "cpu", "cue": "platform", "components": [{"label": "Digital ID", "icon": "id-card"}, {"label": "Payments", "icon": "credit-card"}, {"label": "Notify", "icon": "bell"}, {"label": "AI agents", "icon": "bot"}]}, {"label": "Data", "sub": "Governed and shared", "icon": "database", "cue": "Data", "components": ["Registries", "Open data", "Analytics"]}, {"label": "Infrastructure", "sub": "Hosted in Canada", "icon": "server", "cue": "Infrastructure", "components": [{"label": "Cloud", "icon": "cloud"}, {"label": "Network", "icon": "network"}, {"label": "Security", "icon": "shield-check"}]}]
}
```

## hub

One system as a flat navy tile in the middle, satellites as cards in two columns, each wired by a PCB-routed trace; pulses show the direction of flow.

**Use it for:** One shared system that serves (or collects from) many services.

| Field | Type | Meaning | Cue rule |
|---|---|---|---|
| `center` | object | The central system | |
| `center.label` | string | System name under the chip | |
| `center.sub` | string | Line under the name | |
| `center.icon` | string | Lucide icon name (e.g. "shield-check") | |
| `center.cue` | phrase or seconds | When the chip lands | exact phrase / `word#2` / seconds |
| `satellites` | array | Satellites; the first half sit on the left | |
| `satellites[].label` | string | Satellite name | |
| `satellites[].note` | string | One short line | |
| `satellites[].icon` | string | Lucide icon name (e.g. "shield-check") | |
| `satellites[].cue` | phrase or seconds | When it connects | exact phrase / `word#2` / seconds |
| `direction` | in \| out \| both | Signal direction: in (to the chip, default), out, or both (alternating) | |

**Limits:** Satellites 1-8 (3-8 reads best; up to 4 per side). Satellite label 2 lines, or 1 line plus a note. Satellites without an icon show their number.

```json
{
  "type": "hub",
  "id": "hub",
  "duration": 7,
  "label": "Hub",
  "kicker": "Digital ID",
  "headline": "One sign-in, many services",
  "narration": "Your Alberta.ca Account connects to health, licensing, benefits, permits, education and your wallet.",
  "center": {"label": "Alberta.ca Account", "sub": "Verified digital identity", "icon": "fingerprint"},
  "direction": "out",
  "satellites": [{"label": "MyHealth Records", "icon": "heart-pulse", "cue": "health"}, {"label": "Driver licensing", "icon": "car", "cue": "licensing"}, {"label": "Income supports", "note": "Apply and track", "icon": "hand-coins", "cue": "benefits"}, {"label": "Burn permits", "icon": "flame", "cue": "permits"}, {"label": "Student aid", "icon": "graduation-cap", "cue": "education"}, {"label": "Alberta Wallet", "icon": "wallet", "cue": "wallet"}]
}
```

## network

A relationship graph: round nodes with an icon (or initials), group colours with a legend, edges as chamfered traces with pulses (from -> to) and optional mono labels placed to avoid nodes.

**Use it for:** Who talks to whom; dependencies between organisations or systems.

| Field | Type | Meaning | Cue rule |
|---|---|---|---|
| `nodes` | array | Nodes | |
| `nodes[].id` | string | Node id used by edges | |
| `nodes[].label` | string | Node name (2 lines max) | |
| `nodes[].group` | string | Group name; colours nodes and shows a legend | |
| `nodes[].icon` | string | Lucide icon name (e.g. "shield-check") | |
| `nodes[].x` | number | 0..1 across the diagram (all nodes need x and y to use given positions) | |
| `nodes[].y` | number | 0..1 down the diagram | |
| `nodes[].cue` | phrase or seconds | When the node pops in | exact phrase / `word#2` / seconds |
| `edges` | array | Edges | |
| `edges[].from` | string | Node id | |
| `edges[].to` | string | Node id; pulses travel from -> to | |
| `edges[].label` | string | Short mono label at the middle | |
| `edges[].cue` | phrase or seconds | When the edge draws (default: just after both nodes) | exact phrase / `word#2` / seconds |
| `layout` | circle \| given | circle ignores x/y; default uses x/y when every node has them | |
| `focus` | string | Node id to emphasise; its edges stay bright, the rest dim | |
| `focusCue` | phrase or seconds | When the focus starts | exact phrase / `word#2` / seconds |

**Limits:** Nodes up to 10, edges up to 16 (extra ones are dropped with a warning; an edge to an unknown id is skipped with a warning). Node label 2 lines, edge label about 20 characters.

```json
{
  "type": "network",
  "id": "net",
  "duration": 8,
  "label": "Network",
  "kicker": "Wildfire response",
  "headline": "Who talks to whom in a wildfire",
  "narration": "The operations centre links crews, aircraft and weather. Municipalities and the public get alerts. Health and roads stay in the loop.",
  "focus": "ops",
  "focusCue": "loop",
  "nodes": [{"id": "ops", "label": "Operations centre", "group": "Province", "icon": "radio-tower", "cue": "operations"}, {"id": "crews", "label": "Fire crews", "group": "Field", "icon": "flame", "cue": "crews"}, {"id": "air", "label": "Air tankers", "group": "Field", "icon": "plane", "cue": "aircraft"}, {"id": "wx", "label": "Weather service", "group": "Province", "icon": "cloud-sun", "cue": "weather"}, {"id": "muni", "label": "Municipalities", "group": "Partners", "icon": "landmark", "cue": "Municipalities"}, {"id": "pub", "label": "Public alerts", "group": "Partners", "icon": "megaphone", "cue": "alerts"}, {"id": "ahs", "label": "Health services", "group": "Province", "icon": "hospital", "cue": "Health"}, {"id": "roads", "label": "Roads and closures", "group": "Partners", "icon": "construction", "cue": "roads"}],
  "edges": [{"from": "ops", "to": "crews", "label": "Dispatch"}, {"from": "ops", "to": "air"}, {"from": "wx", "to": "ops", "label": "Forecasts"}, {"from": "ops", "to": "muni"}, {"from": "muni", "to": "pub", "label": "Alerts"}, {"from": "ops", "to": "ahs"}, {"from": "ops", "to": "roads"}, {"from": "crews", "to": "air"}]
}
```

## tree

A hierarchy (root + up to 3 levels) with orthogonal chamfered traces; each branch keeps its colour; nodes grow top-down.

**Use it for:** Org charts, programme structures, decision breakdowns.

| Field | Type | Meaning | Cue rule |
|---|---|---|---|
| `root` | object |  | |
| `root.label` | string | Node name | |
| `root.sub` | string | One short line | |
| `root.icon` | string | Lucide icon name (e.g. "shield-check") | |
| `root.cue` | phrase or seconds | When this node grows in | exact phrase / `word#2` / seconds |
| `root.children` | array | Child nodes, same shape, up to 3 levels below the root | |

**Limits:** 12 nodes and 3 levels below the root (breadth-first; the rest is dropped with a warning). Card width follows the narrowest spacing on its level; label 2 lines, or 1 plus a sub.

```json
{
  "type": "tree",
  "id": "tree",
  "duration": 7,
  "label": "Org",
  "kicker": "Who does what",
  "headline": "Inside the digital service team",
  "narration": "The service owner leads three squads: product, engineering and support. Each squad has its own roles.",
  "root": {"label": "Service owner", "sub": "Accountable for outcomes", "icon": "user-round-check", "children": [{"label": "Product", "cue": "product", "children": [{"label": "Research"}, {"label": "Design"}, {"label": "Content"}]}, {"label": "Engineering", "cue": "engineering", "children": [{"label": "Platform"}, {"label": "Apps"}, {"label": "AI agents"}]}, {"label": "Support", "cue": "support", "children": [{"label": "Contact centre"}, {"label": "Training"}]}]}
}
```

## matrix

A 2x2: tinted quadrants with titles in their outer corners, axis rows under and left of the plot, centre axes as traces, items as pill chips on ring pads. One item can be highlighted (filled, ring pulses, others dim).

**Use it for:** Prioritisation (value vs effort), risk maps, positioning.

| Field | Type | Meaning | Cue rule |
|---|---|---|---|
| `support` | string | A body line under the headline (left column) | |
| `xAxis` | object | An axis | |
| `xAxis.label` | string | Axis name | |
| `xAxis.low` | string | Low end label | |
| `xAxis.high` | string | High end label | |
| `yAxis` | object | An axis | |
| `yAxis.label` | string | Axis name | |
| `yAxis.low` | string | Low end label | |
| `yAxis.high` | string | High end label | |
| `quadrants` | array | Titles in order: top-left, top-right, bottom-left, bottom-right | |
| `quadrants[].title` | string | Quadrant title | |
| `items` | array | Items | |
| `items[].label` | string | Item label (one line) | |
| `items[].x` | number | 0 = left (low) | |
| `items[].y` | number | 0 = bottom (low) | |
| `items[].icon` | string | Lucide icon name (e.g. "shield-check") | |
| `items[].focus` | boolean | true highlights this item | |
| `items[].cue` | phrase or seconds | When the item pops in | exact phrase / `word#2` / seconds |
| `focus` | string | Label of the item to highlight | |
| `focusCue` | phrase or seconds | When the highlight starts | exact phrase / `word#2` / seconds |

**Limits:** Items up to 8, label 1 line (about 30 characters). Headline sits in a left column (up to 4 lines) with an optional support paragraph.

```json
{
  "type": "matrix",
  "id": "matrix",
  "duration": 7,
  "label": "Priorities",
  "kicker": "Where to start",
  "headline": "Pick the quick wins first",
  "highlight": ["quick", "wins"],
  "support": "We scored twelve ideas on value to Albertans and effort to build.",
  "narration": "We placed each idea by value and effort. Online renewals is the clearest quick win.",
  "xAxis": {"label": "Effort", "low": "Low", "high": "High"},
  "yAxis": {"label": "Value", "low": "Low", "high": "High"},
  "quadrants": ["Quick wins", "Big bets", "Nice to have", "Rethink"],
  "focus": "Online renewals",
  "focusCue": "clearest",
  "items": [{"label": "Online renewals", "x": 0.2, "y": 0.84, "icon": "refresh-cw"}, {"label": "Chat assistant", "x": 0.38, "y": 0.66}, {"label": "Digital ID", "x": 0.72, "y": 0.88}, {"label": "Wildfire app", "x": 0.62, "y": 0.6}, {"label": "New letterhead", "x": 0.18, "y": 0.22}, {"label": "Legacy rewrite", "x": 0.86, "y": 0.18}, {"label": "Form tidy-up", "x": 0.35, "y": 0.36}]
}
```

## venn

2 or 3 rings drawn on as spectrum traces with a soft fill, titles on leader traces, items in each region and a navy centre pill.

**Use it for:** Overlap of ideas, criteria or responsibilities.

| Field | Type | Meaning | Cue rule |
|---|---|---|---|
| `sets` | array | The sets | |
| `sets[].title` | string | Set title, beside its ring | |
| `sets[].items` | array | Short items (one line each) | |
| `sets[].cue` | phrase or seconds | When the ring draws | exact phrase / `word#2` / seconds |
| `shared` | array | Items in overlaps | |
| `shared[].of` | array | 1-based set numbers this region belongs to | |
| `shared[].items` | array | Short items (one line each) | |
| `shared[].cue` | phrase or seconds | When the items appear | exact phrase / `word#2` / seconds |
| `centre` | string | Label where all sets meet (a navy pill) | |
| `centreCue` | phrase or seconds | When the centre label pops | exact phrase / `word#2` / seconds |

**Limits:** Sets 2-3, up to 4 items per region, items 1 line (26/24 px then ellipsized). Shared regions use 1-based set numbers in `of`; `of` with all sets lands in the centre.

```json
{
  "type": "venn",
  "id": "venn",
  "duration": 7,
  "label": "Overlap",
  "kicker": "Responsible AI",
  "headline": "Where good AI services live",
  "narration": "A good service is useful, it is safe, and it is fair. Where all three meet, Albertans can trust it.",
  "sets": [{"title": "Useful", "cue": "useful", "items": ["Saves time", "Plain language"]}, {"title": "Safe", "cue": "safe", "items": ["Private", "Secure"]}, {"title": "Fair", "cue": "fair", "items": ["Explainable", "Appealable"]}],
  "shared": [{"of": [1, 2], "items": ["Reliable"]}, {"of": [2, 3], "items": ["Audited"]}, {"of": [1, 3], "items": ["Inclusive"]}],
  "centre": "Trusted",
  "centreCue": "trust"
}
```

## flow

Sources on the left, the system as a tall navy package in the middle (a port per connection, optional stage tag above), outcomes on the right; pulses run in, the system glows as they arrive, then pulses run out.

**Use it for:** Data flows, intake-to-outcome stories, before/after a platform.

| Field | Type | Meaning | Cue rule |
|---|---|---|---|
| `sources` | array | Inputs on the left | |
| `sources[].label` | string | Name | |
| `sources[].note` | string | One short line | |
| `sources[].icon` | string | Lucide icon name (e.g. "shield-check") | |
| `sources[].cue` | phrase or seconds | When it appears | exact phrase / `word#2` / seconds |
| `outcomes` | array | Results on the right | |
| `outcomes[].label` | string | Name | |
| `outcomes[].note` | string | One short line | |
| `outcomes[].icon` | string | Lucide icon name (e.g. "shield-check") | |
| `outcomes[].cue` | phrase or seconds | When it appears | exact phrase / `word#2` / seconds |
| `system` | object | The system in the middle | |
| `system.label` | string | System name | |
| `system.sub` | string | Line under the name | |
| `system.icon` | string | Lucide icon name (e.g. "shield-check") | |
| `system.cue` | phrase or seconds | When the system lands | exact phrase / `word#2` / seconds |
| `stage` | string | Optional stage label above the system (silkscreen tag) | |
| `sourcesTitle` | string | Column title over the sources | |
| `outcomesTitle` | string | Column title over the outcomes | |

**Limits:** Sources 1-5, outcomes 1-5; labels 2 lines, or 1 plus a note. System label up to 3 lines.

```json
{
  "type": "flow",
  "id": "flow",
  "duration": 7,
  "label": "Flow",
  "kicker": "Health data",
  "headline": "From many sources to better care",
  "narration": "Clinics, labs and pharmacies feed one secure record. Out come faster referrals, fewer repeat tests and better planning.",
  "sourcesTitle": "Sources",
  "outcomesTitle": "Outcomes",
  "stage": "Single record",
  "sources": [{"label": "Family clinics", "icon": "stethoscope", "cue": "Clinics"}, {"label": "Labs", "icon": "flask-conical", "cue": "labs"}, {"label": "Pharmacies", "icon": "pill", "cue": "pharmacies"}],
  "system": {"label": "Provincial health record", "sub": "Secure, consented access", "icon": "shield-check", "cue": "secure"},
  "outcomes": [{"label": "Faster referrals", "cue": "faster"}, {"label": "Fewer repeat tests", "cue": "fewer"}, {"label": "Better planning", "note": "Capacity by region", "cue": "planning"}]
}
```

## map

Alberta drawn from lat/lon (49°N, 60°N, 110°W, 120°W and the continental divide), a dot-grid fill, pins that drop with ring pads and numbered badges, a numbered list with counting values on the left, and optional routes as traces with two-way pulses.

**Use it for:** Regional services, locations, coverage, corridors.

| Field | Type | Meaning | Cue rule |
|---|---|---|---|
| `places` | array | Places | |
| `places[].name` | string | Place name; main cities have built-in coordinates | |
| `places[].lat` | number | Latitude (omit for a built-in city) | |
| `places[].lon` | number | Longitude, negative (omit for a built-in city) | |
| `places[].value` | string or number | Value shown in the list (counts up) | |
| `places[].note` | string | One short line under the name in the list | |
| `places[].icon` | string | Lucide icon name (e.g. "shield-check") | |
| `places[].cue` | phrase or seconds | When the pin drops | exact phrase / `word#2` / seconds |
| `routes` | array | Routes between places | |
| `routes[].from` | string | Place name | |
| `routes[].to` | string | Place name | |
| `routes[].label` | string | Short label | |
| `routes[].cue` | phrase or seconds | When the route draws | exact phrase / `word#2` / seconds |
| `valueLabel` | string | Mono caps header over the value column (what the values mean) | |

**Limits:** Places up to 12 (6 per list column), routes up to 8. Built-in cities: Edmonton, Calgary, Red Deer, Lethbridge, Medicine Hat, Grande Prairie, Fort McMurray, Airdrie, Banff, Jasper, plus Lloydminster, Canmore, Cold Lake, Brooks, Peace River, High Level, Hinton, St. Albert, Sherwood Park, Slave Lake, Athabasca, Camrose, Fort Chipewyan. Pin names show only where they do not collide; the list always names every place.

```json
{
  "type": "map",
  "id": "map",
  "duration": 8,
  "label": "Map",
  "kicker": "Registry agents",
  "headline": "Same-day service across Alberta",
  "narration": "Edmonton and Calgary lead, with Red Deer, Lethbridge and the north close behind. The Edmonton to Calgary corridor carries most transfers.",
  "valueLabel": "Same-day rate",
  "places": [{"name": "Edmonton", "value": "94%", "cue": "Edmonton"}, {"name": "Calgary", "value": "92%", "cue": "Calgary"}, {"name": "Red Deer", "value": "89%", "cue": "Red"}, {"name": "Lethbridge", "value": "87%", "cue": "Lethbridge"}, {"name": "Grande Prairie", "value": "81%", "cue": "north"}, {"name": "Fort McMurray", "value": "78%"}, {"name": "Medicine Hat", "value": "85%"}, {"name": "Jasper", "value": "72%", "note": "Seasonal staff"}],
  "routes": [{"from": "Edmonton", "to": "Calgary", "label": "QE II corridor", "cue": "corridor"}]
}
```

## layers

One system as 3-5 translucent isometric sheets; they drop in close together, then spread apart (an exploded view) once the last one lands. Leader traces run from each sheet's corner to its label.

**Use it for:** The anatomy of one thing: what is inside an agent, a service, a dataset.

| Field | Type | Meaning | Cue rule |
|---|---|---|---|
| `layers` | array | Sheets, top first | |
| `layers[].label` | string | Layer name | |
| `layers[].sub` | string | One short line | |
| `layers[].icon` | string | Lucide icon name (e.g. "shield-check") | |
| `layers[].cue` | phrase or seconds | When the sheet drops in | exact phrase / `word#2` / seconds |

**Limits:** Layers 1-5, label 1 line, sub 1 line (2 when there is room). Uncued layers arrive in the first 60% of the narration.

```json
{
  "type": "layers",
  "id": "layers",
  "duration": 7,
  "label": "Exploded",
  "kicker": "Anatomy of an agent",
  "headline": "What is inside an AI agent",
  "narration": "At the top is the conversation. Under it, the plan. Then the tools it may use, and at the base, the rules it must follow.",
  "layers": [{"label": "Conversation", "sub": "Plain-language requests", "icon": "message-square", "cue": "conversation"}, {"label": "Plan", "sub": "Steps it will take", "icon": "list-checks", "cue": "plan"}, {"label": "Tools", "sub": "Forms, records, calendars", "icon": "wrench", "cue": "tools"}, {"label": "Rules", "sub": "Policy, privacy, approvals", "icon": "scale", "cue": "rules"}]
}
```

## screen

A laptop or phone frame; the screenshot powers on with a wipe; up to 4 numbered callouts draw a box on a region and a trace out to a label beside the device.

**Use it for:** Walkthroughs of a form, an app or a dashboard.

| Field | Type | Meaning | Cue rule |
|---|---|---|---|
| `device` | laptop \| phone | Device frame (default laptop) | |
| `asset` | string | Asset id from spec.assets (the screenshot) | |
| `image` | string or object | The scene's own image (an asset id or an image reference); used when asset is not set | |
| `callouts` | array | Callouts | |
| `callouts[].x` | number | Region left, 0..1 of the screenshot width | |
| `callouts[].y` | number | Region top, 0..1 of the screenshot height | |
| `callouts[].w` | number | Region width, 0..1 | |
| `callouts[].h` | number | Region height, 0..1 | |
| `callouts[].label` | string | Callout text (3 lines max) | |
| `callouts[].side` | left \| right | Force the label side (default: the region's side) | |
| `callouts[].cue` | phrase or seconds | When the callout draws | exact phrase / `word#2` / seconds |

**Limits:** Callouts up to 4, label 3 lines (30 down to 24 px). Regions are 0..1 of the screenshot (it is fitted inside the screen, never cropped). Labels stack on the side of their region (or `side`) and are pushed apart so they never overlap.

```json
{
  "type": "screen",
  "id": "screen",
  "duration": 8,
  "label": "Walkthrough",
  "kicker": "Burn permits",
  "headline": "Applying for a burn permit online",
  "device": "laptop",
  "asset": "permit",
  "narration": "The steps show where you are. Enter the land location, pin the burn site on the map, then continue to the burn type.",
  "callouts": [{"x": 0.03, "y": 0.115, "w": 0.19, "h": 0.29, "label": "Five short steps", "cue": "steps"}, {"x": 0.265, "y": 0.27, "w": 0.68, "h": 0.085, "label": "Land location, filled from your last permit", "cue": "land"}, {"x": 0.267, "y": 0.403, "w": 0.676, "h": 0.15, "label": "Pin the site; fire danger is checked live", "cue": "pin"}, {"x": 0.755, "y": 0.654, "w": 0.188, "h": 0.06, "label": "Continue to the burn type", "cue": "continue"}]
}
```

## roundtable

A person in the middle and the ministries round them, the diagram of a citizen-journey one-pager, animated: a round portrait (initials when there is none), the name, up to two tags and a goal pill; 3 to 8 seats in two columns, each a small-caps ministry label over a bold line of what it brings. Every seat is wired to the person by a routed trace on its cue, and signals run toward the person. Shaded seats take a tint of the accent; an optional legend under the diagram explains it.

**Use it for:** who sits at a person's table: the ministries or services round one plan.

| Field | Type | Meaning | Cue rule |
|---|---|---|---|
| `person` (required) | object | The person at the centre | |
| `person.name` | string | The name under the portrait | |
| `person.portrait` | asset id | A square face crop from the spec's `assets` (initials when absent) | |
| `person.tags` | array of strings | Up to two short lines under the name | |
| `person.goal` | string | A pill under the tags ("A new start this September") | |
| `person.cue` | phrase or seconds | When the person lands | exact phrase / `word#2` / seconds |
| `seats` (required) | array | 3 to 8 seats; the first half sit on the left | |
| `seats[].label` | string | The ministry, small caps, up to two lines (62 characters fits) | |
| `seats[].text` | string | What it brings, bold, up to two lines (about 60 characters) | |
| `seats[].icon` | string | Lucide icon name | |
| `seats[].shaded` | boolean | true fills the card with a tint of the accent | |
| `seats[].cue` | phrase or seconds | When the seat connects | exact phrase / `word#2` / seconds |
| `legend` | string | A line under the diagram ("Shaded: ministries at her roundtable") | |
| `kicker`, `headline` | | As on the other structure screens | `headlineCue` |

**Limits:** 3 to 8 seats (more are dropped with a warning), labels and lines ≤ 70 characters each; with eight long seats the type steps down so both columns fit.
