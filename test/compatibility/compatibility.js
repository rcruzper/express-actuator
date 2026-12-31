'use strict'

// Runs the packed package on every Node.js version that engines supports.
// It is the only test on the old versions, so it must run every branch of
// lib/, with only the syntax, the APIs and the built-in modules of the oldest
// version. The exact responses are the job of the behavior tests.

const assert = require('assert')
const fs = require('fs')
const http = require('http')
const os = require('os')
const path = require('path')
const express = require('express')
const actuator = require('express-actuator')

const packageJson = JSON.stringify({
  name: 'compatibility-app',
  description: 'App for the compatibility test',
  version: '1.2.3'
})

const gitProperties = [
  'git.branch=main',
  'git.commit.id=1a24c24f0b6e4d0c9a8e7f6d5c4b3a2918070605',
  'git.commit.id.abbrev=1a24c24',
  'git.commit.time=2016-06-15T12:00:00.000Z',
  'git.commit.user.email=jane.doe@example.com',
  'git.commit.user.name=Jane Doe',
  'git.commit.message.full=Add the compatibility test',
  'git.commit.message.short=Add the compatibility test'
].join('\n')

const completeProject = {
  'package.json': packageJson,
  'git.properties': gitProperties
}

const scenarios = [
  {
    name: 'default options',
    files: completeProject,
    options: undefined,
    check: async (request) => {
      await expectJson(request, '/health', ['status'])
      await expectJson(request, '/metrics', ['mem', 'uptime'])
      await expectJson(request, '/info', ['build', 'git'])
      await expectJson(request, '/info', ['build', 'git'])
    }
  },
  {
    name: 'all info options and a base path',
    files: completeProject,
    options: {
      basePath: '/management',
      infoGitMode: 'full',
      infoDateFormat: 'YYYY-MM',
      infoBuildOptions: { environment: 'compatibility' }
    },
    check: async (request) => {
      await expectJson(request, '/management/health', ['status'])
      await expectJson(request, '/management/metrics', ['mem', 'uptime'])
      await expectJson(request, '/management/info', ['build', 'git'])
      assert.strictEqual((await request('/health')).status, 404)
    }
  },
  {
    name: 'custom endpoints',
    files: completeProject,
    options: {
      customEndpoints: [
        { id: 'dependencies', controller: (req, res) => res.json({ database: 'UP' }) },
        { id: '/info', controller: (req, res) => res.json({ custom: true }) }
      ]
    },
    check: async (request) => {
      await expectJson(request, '/dependencies', ['database'])
      await expectJson(request, '/info', ['custom'])
    }
  },
  {
    name: 'deprecated string option',
    files: completeProject,
    options: '/admin',
    check: async (request) => {
      await expectJson(request, '/admin/health', ['status'])
      await expectJson(request, '/admin/info', ['build'])
    }
  },
  {
    name: 'project without package.json and git.properties',
    files: {},
    options: undefined,
    check: async (request) => {
      await expectJson(request, '/info', [])
    }
  },
  {
    name: 'project with a package.json that is not valid JSON',
    files: { 'package.json': '{', 'git.properties': gitProperties },
    options: undefined,
    check: async (request) => {
      await expectJson(request, '/info', ['git'])
    }
  }
]

async function expectJson (request, urlPath, keys) {
  const response = await request(urlPath)
  assert.strictEqual(response.status, 200, urlPath)
  assert.deepStrictEqual(Object.keys(response.body).sort(), keys.slice().sort(), urlPath)
}

async function inProject (files, run) {
  const initialDirectory = process.cwd()
  const directory = fs.mkdtempSync(path.join(os.tmpdir(), 'express-actuator-compatibility-'))
  Object.keys(files).forEach((name) => fs.writeFileSync(path.join(directory, name), files[name]))
  process.chdir(directory)

  try {
    await run()
  } finally {
    process.chdir(initialDirectory)
    Object.keys(files).forEach((name) => fs.unlinkSync(path.join(directory, name)))
    fs.rmdirSync(directory)
  }
}

async function withActuator (options, check) {
  const app = express()
  app.use(actuator(options))

  const server = await listen(app)
  try {
    await check((urlPath) => get(server.address().port, urlPath))
  } finally {
    await close(server)
  }
}

function listen (app) {
  return new Promise((resolve, reject) => {
    const server = app.listen(0, '127.0.0.1', () => resolve(server))
    server.on('error', reject)
  })
}

function close (server) {
  return new Promise((resolve, reject) => {
    server.close((err) => err ? reject(err) : resolve())
  })
}

function get (port, urlPath) {
  return new Promise((resolve, reject) => {
    http.get({ host: '127.0.0.1', port, path: urlPath, agent: false }, (res) => {
      let text = ''
      res.setEncoding('utf8')
      res.on('data', (chunk) => { text += chunk })
      res.on('end', () => {
        const isJson = /^application\/json/.test(res.headers['content-type'])
        resolve({ status: res.statusCode, body: isJson ? JSON.parse(text) : text })
      })
    }).on('error', reject)
  })
}

async function main () {
  let failures = 0
  for (const scenario of scenarios) {
    try {
      await inProject(scenario.files, () => withActuator(scenario.options, scenario.check))
      console.log(`ok - ${scenario.name}`)
    } catch (err) {
      failures++
      console.log(`not ok - ${scenario.name}`)
      console.log(err)
    }
  }

  process.exitCode = failures > 0 ? 1 : 0
}

main().catch((err) => {
  console.error(err)
  process.exitCode = 1
})
