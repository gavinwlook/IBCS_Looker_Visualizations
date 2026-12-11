/**
 * Builds each IBCS visualization entrypoint into a self-contained classic IIFE
 * script under `viz/ibcs_*.js` compatible with Looker `manifest.lkml`.
 *
 * Usage:
 *   npm run build
 *   # or build a single chart:
 *   VIZ_ENTRY=timeseries npx vite build
 */
import {defineConfig} from 'vite';

const ENTRIES: Readonly<Record<string, {entry: string; outName: string}>> = {
  timeseries: {
    entry: 'packages/viz-timeseries/main.ts',
    outName: 'ibcs_timeseries.js',
  },
  variance_bar: {
    entry: 'packages/viz-variance-bar/main.ts',
    outName: 'ibcs_variance_bar.js',
  },
  waterfall: {
    entry: 'packages/viz-waterfall/main.ts',
    outName: 'ibcs_waterfall.js',
  },
  table: {
    entry: 'packages/viz-table/main.ts',
    outName: 'ibcs_table.js',
  },
};

const targetKey = process.env['VIZ_ENTRY'] ?? 'timeseries';
const target = ENTRIES[targetKey] ?? ENTRIES['timeseries'];

export default defineConfig({
  build: {
    outDir: 'viz',
    emptyOutDir: false,
    lib: {
      entry: target.entry,
      name: `LookerIbcs_${targetKey}`,
      formats: ['iife'],
      fileName: () => target.outName,
    },
    rollupOptions: {
      output: {
        inlineDynamicImports: true,
      },
    },
  },
});
