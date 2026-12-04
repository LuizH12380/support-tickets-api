export default {
  import: ['features/support/**/*.ts', 'features/step_definitions/**/*.ts'],
  paths: ['features/**/*.feature'],
  format: ['progress-bar', 'summary'],
  strict: true,
};
