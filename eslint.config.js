'use strict'

const neostandard = require('neostandard')

module.exports = [
  ...neostandard({
    env: ['mocha'],
    ignores: neostandard.resolveIgnoresFromGitignore()
  }),
  {
    files: ['lib/**/*.js', 'test/compatibility/**/*.js'],
    rules: {
      'n/no-unsupported-features/es-builtins': 'error',
      'n/no-unsupported-features/es-syntax': 'error',
      'n/no-unsupported-features/node-builtins': 'error'
    }
  }
]
