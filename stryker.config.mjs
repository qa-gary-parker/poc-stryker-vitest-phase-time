export default {
  testRunner: 'vitest',
  mutate: ['src/**/*.ts'],
  coverageAnalysis: 'perTest',
  reporters: ['clear-text', 'json', 'html'],
  clearTextReporter: { allowColor: false, logTests: false },
};
