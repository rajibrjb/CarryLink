import type { Config } from 'jest';

const config: Config = {
  moduleFileExtensions: ['js', 'json', 'ts'],
  rootDir: 'src',
  testRegex: '.*\\.spec\\.ts$',
  transform: { '^.+\\.(t|j)s$': 'ts-jest' },
  collectCoverageFrom: ['**/*.(t|j)s'],
  coverageDirectory: '../coverage/unit',
  testEnvironment: 'node',
  coverageThreshold: {
    global: { lines: 80, functions: 80 },
    // Critical paths — 100% required
    './modules/jobs/job-state-machine.ts':    { lines: 100, functions: 100 },
    './modules/payments/escrow.service.ts':   { lines: 100, functions: 100 },
    './modules/matching/matching.service.ts':         { lines: 100, functions: 100 },
    './modules/payments/*':                           { lines: 100, functions: 100 },
  },
};

export default config;
