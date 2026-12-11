/**
 * Helper script for building all 4 Looker IIFE bundles sequentially after
 * migrating this repo to standalone Git + Vite (`pnpm build`).
 */
import {execFileSync} from 'node:child_process';

for (const entry of [
  'timeseries',
  'variance_bar',
  'pin',
  'waterfall',
  'line',
  'table',
  'tree',
]) {
  execFileSync('npx', ['vite', 'build'], {
    stdio: 'inherit',
    env: {...process.env, VIZ_ENTRY: entry},
  });
}
