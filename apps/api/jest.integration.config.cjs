/* global module, process */
process.env.NODE_ENV = 'test';

/** @type {import('jest').Config} */
module.exports = {
  moduleFileExtensions: ['js', 'json', 'ts'],
  moduleNameMapper: {
    '^(\\.{1,2}/.*)\\.js$': '$1',
    '^@flash-sale/domain$': '<rootDir>/../../packages/domain/src/index.ts',
    '^@resource-forge/core$': '<rootDir>/../../../../resource-forge/packages/core/src/index.ts',
    '^@resource-forge/graphql$':
      '<rootDir>/../../../../resource-forge/packages/graphql/src/index.ts',
    '^@resource-forge/nest$': '<rootDir>/../../../../resource-forge/packages/nest/src/index.ts',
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
    '^.+\\.(t|j)s$': 'ts-jest',
  },
  transformIgnorePatterns: ['/node_modules/(?!(@resource-forge)/)'],
};
