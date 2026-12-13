import { defineConfig } from 'vitest/config';

// The schematic specs run in Node, apart from `ng test`: npm run test:schematics
export default defineConfig({
  test: { environment: 'node', include: ['**/*.test.ts'], testTimeout: 60000 },
});
