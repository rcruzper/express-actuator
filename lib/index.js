'use strict'

const express = require('express')
const { normalizeOptions } = require('./options')
const { createProjectFilesReader } = require('./project-files')
const { buildInfo, gitInfo } = require('./info')

module.exports = function actuatorMiddleware (options) {
  const opts = normalizeOptions(options)
  const projectFiles = createProjectFilesReader()

  const defaultEndpoints = {
    '/info': () => ({
      build: buildInfo(projectFiles.packageJson(), opts.infoBuildOptions),
      git: gitInfo(projectFiles.gitProperties(), opts.infoGitMode, opts.infoDateFormat)
    }),
    '/metrics': () => ({
      mem: process.memoryUsage(),
      uptime: process.uptime()
    }),
    '/health': () => ({
      status: 'UP'
    })
  }

  const router = express.Router()

  Object.keys(defaultEndpoints)
    .filter((id) => !opts.customEndpoints.some((endpoint) => endpoint.id === id))
    .forEach((id) => {
      router.get(opts.basePath + id, (req, res) => res.status(200).json(defaultEndpoints[id]()))
    })

  opts.customEndpoints.forEach((endpoint) => {
    router.get(opts.basePath + endpoint.id, endpoint.controller)
  })

  return router
}
