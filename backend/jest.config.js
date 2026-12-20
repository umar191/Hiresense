// backend/jest.config.js
export default {
  testEnvironment: 'node',
  // Enable ES module support
  transform: {},
  // Only look in the tests folder
  testMatch: ['**/tests/**/*.test.js'],
  // ESM mocking (jest.unstable_mockModule) is enabled by running node with
  // --experimental-vm-modules — see the "test" script in package.json.
};
