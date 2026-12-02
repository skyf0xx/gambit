import { defineConfig } from 'vitest/config';
import base from '../vite.config';

// The routing check (eval/routing.eval.ts) runs against a real model, so it
// sits outside `npm test` and runs only through `npm run routing`. Its own
// test block replaces the base one (mergeConfig would add to include).
export default defineConfig({
  ...base,
  test: { ...base.test, include: ['eval/**/*.eval.ts'], testTimeout: 120_000, hookTimeout: 120_000 },
});
