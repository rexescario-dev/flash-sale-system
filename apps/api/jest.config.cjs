/* global module, process, require */
process.env.NODE_ENV = 'test';

// eslint-disable-next-line @typescript-eslint/no-require-imports -- CJS jest config; loads the shared RF transform fragment
const rf = require('./jest.rf-transform.cjs');

/** @type {import('jest').Config} */
module.exports = {
  collectCoverageFrom: ['**/*.(t|j)s'],
  coverageDirectory: '../coverage',
  moduleFileExtensions: ['js', 'json', 'ts'],
  moduleNameMapper: {
    '^(\\.{1,2}/.*)\\.js$': '$1',
    '^@flash-sale/domain$': '<rootDir>/../../../packages/domain/src/index.ts',
  },
  rootDir: 'src',
  testEnvironment: 'node',
  testRegex: '.*\\.spec\\.ts$',
  transform: {
    ...rf.transform,
    '^.+\\.(t|j)s$': 'ts-jest',
  },
  transformIgnorePatterns: rf.transformIgnorePatterns,
};
