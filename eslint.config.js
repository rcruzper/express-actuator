'use strict'

const js = require('@eslint/js')
const neostandard = require('neostandard')

module.exports = [
  js.configs.recommended,
  ...neostandard({ ignores: neostandard.resolveIgnoresFromGitignore() }),
  {
    files: ['lib/**/*.js', 'test/compatibility/**/*.js'],
    rules: {
      'n/no-unsupported-features/es-builtins': 'error',
      'n/no-unsupported-features/es-syntax': 'error',
      'n/no-unsupported-features/node-builtins': 'error'
    }
  }
]
