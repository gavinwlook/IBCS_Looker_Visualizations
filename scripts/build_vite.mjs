/**
 * Helper script for building all 7 Looker IIFE bundles sequentially (`npm run build`).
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
