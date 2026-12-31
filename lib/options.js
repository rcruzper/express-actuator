'use strict'

const util = require('util')

const defaults = {
  basePath: '',
  infoGitMode: 'simple',
  infoDateFormat: null,
  customEndpoints: []
}

const optionsFromString = util.deprecate((basePath) => {
  return {
    basePath,
    customEndpoints: []
  }
}, '[express-actuator] Parameter must be an object. Support for string will be removed in the next major release.')

function normalizeOptions (options) {
  const opts = typeof options === 'string'
    ? optionsFromString(options)
    : Object.assign({}, defaults, options)

  if (opts.basePath) {
    opts.basePath = withLeadingSlash(opts.basePath)
  }

  opts.customEndpoints = opts.customEndpoints.map(function (endpoint) {
    endpoint.id = withLeadingSlash(endpoint.id)
    return endpoint
  })

  return opts
}

function withLeadingSlash (path) {
  return path[0] === '/' ? path : `/${path}`
}

module.exports = { normalizeOptions }
