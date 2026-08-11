/* global module, process */
process.env.NODE_ENV = 'test';

/** @type {import('jest').Config} */
module.exports = {
  collectCoverageFrom: ['**/*.(t|j)s'],
  coverageDirectory: '../coverage',
  moduleFileExtensions: ['js', 'json', 'ts'],
  moduleNameMapper: {
    '^(\\.{1,2}/.*)\\.js$': '$1',
    '^@flash-sale/domain$': '<rootDir>/../../../packages/domain/src/index.ts',
    '^@resource-forge/core/(.*)$': '<rootDir>/../../../../../resource-forge/packages/core/src/$1',
    // Local RF packages (EPIC-11): map to TypeScript sources for Jest/CJS
    '^@resource-forge/core$': '<rootDir>/../../../../../resource-forge/packages/core/src/index.ts',
    '^@resource-forge/graphql/(.*)$':
      '<rootDir>/../../../../../resource-forge/packages/graphql/src/$1',
    '^@resource-forge/graphql$':
      '<rootDir>/../../../../../resource-forge/packages/graphql/src/index.ts',
    '^@resource-forge/nest/(.*)$': '<rootDir>/../../../../../resource-forge/packages/nest/src/$1',
    '^@resource-forge/nest$': '<rootDir>/../../../../../resource-forge/packages/nest/src/index.ts',
  },
  rootDir: 'src',
  testEnvironment: 'node',
  testRegex: '.*\\.spec\\.ts$',
  transform: {
    '^.+\\.(t|j)s$': 'ts-jest',
  },
  transformIgnorePatterns: ['/node_modules/(?!(@resource-forge)/)'],
};
