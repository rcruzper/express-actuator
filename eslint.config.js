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
  },
  {
    files: ['lib/**/*.js'],
    rules: {
      'no-restricted-syntax': ['error', {
        selector: 'Program > VariableDeclaration[kind=/^(let|var)$/]',
        message: 'Every actuator() instance shares the module variables. Keep the state in the instance.'
      }]
    }
  }
]
