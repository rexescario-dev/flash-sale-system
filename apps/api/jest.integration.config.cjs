/* global module, process, require */
process.env.NODE_ENV = 'test';

// eslint-disable-next-line @typescript-eslint/no-require-imports -- CJS jest config; loads the shared RF transform fragment
const rf = require('./jest.rf-transform.cjs');

/** @type {import('jest').Config} */
module.exports = {
  moduleFileExtensions: ['js', 'json', 'ts'],
  moduleNameMapper: {
    '^(\\.{1,2}/.*)\\.js$': '$1',
    '^@flash-sale/domain$': '<rootDir>/../../packages/domain/src/index.ts',
  },
  rootDir: '.',
  testEnvironment: 'node',
  testMatch: [
    '<rootDir>/test/fixtures/**/*.spec.ts',
    '<rootDir>/test/flash-sale/**/*.spec.ts',
    '<rootDir>/test/graphql/**/*.spec.ts',
    '<rootDir>/test/purchase/**/*.spec.ts',
    '<rootDir>/test/redis/**/*.spec.ts',
  ],
  testTimeout: 30_000,
  transform: {
    ...rf.transform,
    '^.+\\.(t|j)s$': 'ts-jest',
  },
  transformIgnorePatterns: rf.transformIgnorePatterns,
};
