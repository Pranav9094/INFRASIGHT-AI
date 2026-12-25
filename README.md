# INFRA-SIGHT

A browser-only infrastructure operations demo covering two public-reference bridges (**Atal Setu** and **Sudarshan Setu**) alongside two sample **DEMO** roads and two sample **DEMO** drainage assets. It keeps source-linked public context separate from clearly labeled demo inspection, condition, maintenance history, and work-order data.

## Run locally

```bash
npm install
npm run dev
```

The demo has no application backend, API keys, login, or server-side persistence. Work orders, maintenance history, records, and estimator edits are saved in this browser's local storage. Use **Reset demo** to restore the seeded example data.

## Validation

```bash
npm test
npm run lint
npm run build
```

## Data labels and sources

- **Public reference** values and source links are maintained in `src/data/assets.ts` (re-exported by `src/data/bridges.ts`) for Atal Setu and Sudarshan Setu. Atal Setu's map point is approximate; prototype locations should not be treated as surveyed asset coordinates.
- **Live** weather is an area estimate fetched from Open-Meteo, refreshed every 15 minutes. It is not a field sensor and does not affect the risk score. If the request fails, a previously saved reading is labeled **SAVED**.
- **DEMO** assets (2 sample roads and 2 sample drains), inspection observations, NDT/test readings, condition profiles, work orders, maintenance history records, milestone dates, and cost-estimator defaults are illustrative examples—not verified inspection evidence or contractor quotes.
- The risk score is an explainable weighted sample of engineering judgements, not an automated diagnosis or prediction. A qualified engineer must make the final decision.

## Workspace overview

1. **Overview:** View all assets with **All / Bridges / Roads / Drainage** filters, sorted by risk score descending, with live area weather and an interactive Leaflet map. Click any asset card, map marker, or attention item to open its type-suited detail view.
2. **Asset Detail:** Inspect source-linked public facts (for bridges) or `DEMO` specs (for roads and drainage), interactive component schematics, weighted risk breakdowns, type-appropriate inspection tables, maintenance plans, and CSV-exportable records.
3. **Field Work:** Switch among Field Officer, Engineer, and Manager. Filter by asset type or individual asset, report an issue on any bridge, road, or drain, assign work, attach photo proof, verify it, and close it.
4. **Maintenance History:** Browse completed and closed maintenance records across all assets with date, asset, type, work done, status, and cost (when available). Filter by asset type, asset, date range, and search; closing a work order in Field Work adds it here automatically without duplicates.
5. **Reports & Plan:** Select any asset, edit type-appropriate cost-estimator quantities and rates, and export a monthly PDF report. Use **Reset demo** to restore the initial state.

No material degradation percentage or collapse prediction is presented. Risk bands are 0–39 Low, 40–69 Medium, and 70–100 High.
