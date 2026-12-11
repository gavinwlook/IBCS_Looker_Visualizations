/**
 * Helper script for building all 4 Looker IIFE bundles sequentially (`npm run build`).
 */
import {execFileSync} from 'node:child_process';

for (const entry of ['timeseries', 'variance_bar', 'waterfall', 'table']) {
  execFileSync('npx', ['vite', 'build'], {
    stdio: 'inherit',
    env: {...process.env, VIZ_ENTRY: entry},
  });
}
