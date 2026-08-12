/* global module */
/**
 * Transforms ESM-only published dependencies (e.g. @resource-forge/*) to CommonJS
 * for Jest, which runs under Node's CJS require(). ts-jest handles app source;
 * this handles pre-built .js in node_modules that ship only an ESM entry point.
 */
module.exports = {
  plugins: [
    // loose: true uses plain mutable property assignment instead of
    // Object.defineProperty-based read-only getters, so jest.spyOn can
    // redefine named exports (e.g. spying on invokeOperation in tests).
    ['@babel/plugin-transform-modules-commonjs', { loose: true }],
  ],
};
