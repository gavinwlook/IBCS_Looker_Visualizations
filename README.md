# IBCS Visualizations Suite for Looker

<p align="left">
  <img src="assets/ibcs_icon.png" alt="IBCS Visualizations Suite" width="72" />
</p>

A suite of four **IBCS (International Business Communication Standards)** custom visualizations for Looker (Custom Visualization API v2), built with strict TypeScript and pure DOM/SVG primitives with **zero external runtime dependencies**.

Pre-compiled production bundles are included in `viz/`, along with a root `manifest.lkml` and `marketplace.json`, so you can install all four visualizations directly into Looker with **no build step required**.

---

## Visualizations Included

| ID | Default Label | Bundle | Purpose |
| :--- | :--- | :--- | :--- |
| `ibcs_timeseries` | **IBCS Time-Series Variance** | `viz/ibcs_timeseries.js` | Horizontal time-series columns or lines (`AC` solid, `FC`/`rFC` hatched, `PL` hollow, `PY` grey) with synchronized absolute variance (`Δ`) bars, relative variance (`Δ%`) pins + outlier arrowheads, and automatic `AC \| FC` cutoff divider. |
| `ibcs_variance_bar` | **IBCS Structural Variance Bar** | `viz/ibcs_variance_bar.js` | Vertical structural categories with horizontal overlapping scenario bars, aligned `Δ` bars and `Δ%` pins, plus automatic **shared-scale Small Multiples** when a 2nd grouping dimension is selected. |
| `ibcs_waterfall` | **IBCS Waterfall / Bridge** | `viz/ibcs_waterfall.js` | Horizontal or vertical bridge supporting **Variance Bridge** (`Ref → Δ Categories → AC` with Top-N + Other folding) and **P&L / Account Waterfall** (`Gross − Rebates − Discounts = Net`). |
| `ibcs_table` | **IBCS Variance Table** | `viz/ibcs_table.js` | Clean hairline financial table with multi-dimension indented subtotals, configurable Grand Total row, inline SVG comparison bars, inline diverging `Δ` bars, inline `Δ%` pins, and Looker `printSize` PDF expansion. |

---

## Installing in Looker

### Option 1: Looker Marketplace — Install via Git URL *(Recommended, Instance-Wide)*

1. In Looker, click the **Marketplace** icon (storefront) in the top navigation bar.
2. Select **Manage** → click the **`⋮` (Options)** button → **Install via Git URL**.
3. Enter:
   - **Git Repository URL:** `https://github.com/gavinwlook/IBCS_Looker_Visualizations.git`
   - **Git Commit SHA** (or release tag) from this repository.
4. Click **Install**. Optionally customize the four visualization labels during setup.
5. All four IBCS visualizations are immediately available in Explores across your Looker instance.

### Option 2: Connect as a Standalone LookML Project *(Public or Private Repo)*

1. In Looker, go to **Develop → Manage LookML Projects → New LookML Project**.
2. Create a **Blank Project** (e.g., `ibcs_looker_visualizations`).
3. Configure Git in the Looker IDE to connect to `https://github.com/gavinwlook/IBCS_Looker_Visualizations.git`.
4. Pull from remote, validate LookML, and **Deploy to Production**.
5. Looker registers the four visualizations from `manifest.lkml` across your entire instance.

### Option 3: Add to an Existing LookML Project *(Self-Contained / Air-Gapped)*

1. Download the four compiled JS files from `viz/` (`ibcs_timeseries.js`, `ibcs_variance_bar.js`, `ibcs_waterfall.js`, `ibcs_table.js`) and upload them into a `viz/` folder in your LookML project.
2. Append the four `visualization:` blocks from [`manifest.lkml`](manifest.lkml) into your project's `manifest.lkml` (preserving any existing `project_name:`, `application:`, or `constant:` blocks).
3. **Commit Changes & Push → Deploy to Production**. *(Looker requires `manifest.lkml` and local visualization files to be deployed to Production before they appear in the visualization picker.)*

### Option 4: Hosted HTTPS URLs *(Optional — GitHub Pages / GCS / CDN)*

If you enable **GitHub Pages** (or host `viz/ibcs_*.js` on a CDN/GCS bucket serving `application/javascript` over HTTPS), a Looker Admin can register each visualization under **Admin → Platform → Visualizations → Add Visualization** using its hosted HTTPS URL.

> **Note:** Do not use raw `github.com/.../blob/...` URLs directly in Looker's Admin panel, as GitHub serves raw files as `text/plain` rather than `application/javascript`.

---

## Supported LookML Data Shapes

Both common financial modeling shapes work automatically with zero query reshaping:

1. **Pivoted Scenario Dimension *(Recommended)***
   - 1–2 dimensions + 1+ measures pivoted by a scenario/version dimension (e.g., `AC`, `rFC`, `FCT`, `PL`, `PY`).
   - Automatically filters Looker row totals (`!pivot.is_total`), prefers rolling forecast (`rFC`) over static forecast (`FCT`), splices null `AC` future periods seamlessly into `FC`, and exposes manual overrides under the **Data** tab.
2. **Measure-per-Scenario (Flat Columns)**
   - 1–2 dimensions + separate scenario measures (e.g., `revenue_ac`, `revenue_fc`, `revenue_pl`, `revenue_py`), with automatic fallback to generic 2-measure comparisons.

---

## Chart Configuration Options

Each visualization exposes four clean configuration tabs organized like native Looker charts:

- **Plot:** Chart style (Columns / Lines), variance tiers (`Δ`, `Δ%`), comparison baseline (**Prior Year (PY)** vs. **Plan / Budget (PL)**), favorable direction (**Higher is Better** vs. **Lower is Better**), sorting, Small Multiples / hierarchy toggles, and Waterfall mode & orientation.
- **Header:** Toggleable IBCS 3-line header (**Subtitle / Context**, **Chart Title**, **Key Takeaway Message**) with smart auto-generated defaults.
- **Values:** Number scale (`Auto`, `Exact`, `Thousands`, `Millions`, `Billions`), custom unit label override, variance color presets (**Accessible Green / Red**, **IBCS Classic Green / Red**, or **Custom Colors** with color pickers), `% variance` outlier cap, and manual axis maximum for cross-tile scale sync.
- **Data:** Optional manual overrides for auto-detected **Metric to Plot** and **AC / FC / PL / PY** series mappings.

> **Explore Experience Note:** Looker's **New Explore Experience** (`/explore-next/`) renders all four IBCS visualizations, but currently only shows the `Style` configuration panel for 16 built-in chart types. To edit visualization configuration options interactively, click **`⋮` → Switch to classic Explore** and use the **Edit** panel — all saved settings carry over automatically to New Explore, Looks, and Dashboards.

---

## Local Development & Building from Source

The pre-built `viz/ibcs_*.js` bundles are already committed, so end users do not need Node.js. For contributors modifying TypeScript source:

```bash
npm install

# Run unit tests (Vitest + jsdom)
npm test

# Type-check and rebuild all 4 self-contained IIFE bundles into viz/ibcs_*.js
npm run build
```

### Interactive Browser Preview Harness

Open `harness/index.html` through any local static HTTP server (from the repo root) to preview all four compiled bundles side-by-side with synthetic financial data:

```bash
npx vite --open /harness/index.html
# or
python3 -m http.server 8080
# then open http://localhost:8080/harness/index.html
```

---

## Repository Structure

```text
.
├── manifest.lkml              # Looker project manifest registering all 4 visualizations
├── marketplace.json           # Looker Marketplace "Install via Git URL" metadata
├── viz/                       # Pre-built self-contained Looker API v2 bundles
│   ├── ibcs_timeseries.js
│   ├── ibcs_variance_bar.js
│   ├── ibcs_waterfall.js
│   └── ibcs_table.js
├── packages/
│   ├── ibcs-core/             # Shared IBCS tokens, scenario adapter, formatting, options, SVG primitives
│   ├── viz-timeseries/        # IBCS Time-Series Variance
│   ├── viz-variance-bar/      # IBCS Structural Variance Bar & Small Multiples
│   ├── viz-waterfall/         # IBCS Waterfall / Bridge
│   └── viz-table/             # IBCS Financial Variance Table
├── harness/                   # Local browser preview harness with synthetic fixtures
├── assets/ibcs_icon.png       # Marketplace icon
├── scripts/build_vite.mjs     # Multi-entrypoint Vite build script
├── vite.config.ts
├── vitest.config.ts
├── package.json
├── tsconfig.json
└── LICENSE
```

## License

[MIT](LICENSE)
