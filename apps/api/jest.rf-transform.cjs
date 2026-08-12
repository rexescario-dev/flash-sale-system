/* global module, require */
/**
 * Shared by jest.config.cjs and jest.integration.config.cjs: @resource-forge/*
 * ships ESM-only dist with no `require` condition, so Node's CJS require()
 * (which Jest uses) can't load it directly. Convert import/export to
 * CommonJS via babel before ts-jest ever sees it — app source is unaffected.
 *
 * transformIgnorePatterns must check the whole remaining path, not just the
 * segment adjacent to the first `node_modules/`: pnpm nests packages under
 * node_modules/.pnpm/<pkg>@<version>/node_modules/<pkg>, so a lookahead
 * anchored to the next segment matches (and excludes) at the *first*
 * node_modules/ — before ever reaching the real @resource-forge/ segment.
 */
module.exports = {
  transform: {
    '/node_modules/@resource-forge/.+\\.js$': [
      'babel-jest',
      { configFile: require.resolve('./babel-node-modules.config.cjs') },
    ],
  },
  transformIgnorePatterns: ['/node_modules/(?!.*@resource-forge)'],
};
