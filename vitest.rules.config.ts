import { defineConfig } from 'vitest/config'

// The security rules, against the Firestore emulator: npm run test:rules
export default defineConfig({
  test: { environment: 'node', include: ['rules-tests/**/*.test.ts'], fileParallelism: false },
})
