'use strict'

// Runs on every Node.js version that engines supports, with only the
// built-in modules: keep the syntax and the APIs of the oldest version.

const assert = require('assert')
const fs = require('fs')
const http = require('http')
const os = require('os')
const path = require('path')
const express = require('express')
const actuator = require('express-actuator')

const packageJson = {
  name: 'smoke-app',
  description: 'App for the smoke test',
  version: '1.2.3'
}

const gitProperties = [
  'git.branch=main',
  'git.commit.id=1a24c24f0b6e4d0c9a8e7f6d5c4b3a2918070605',
  'git.commit.id.abbrev=1a24c24',
  'git.commit.time=2016-06-15T12:00:00.000Z',
  'git.commit.user.email=jane.doe@example.com',
  'git.commit.user.name=Jane Doe',
  'git.commit.message.full=Add the smoke test',
  'git.commit.message.short=Add the smoke test'
].join('\n')

const scenarios = {
  'default options': () => withActuator(undefined, async (request) => {
    assert.deepStrictEqual(await request('/health'), { status: 200, body: { status: 'UP' } })

    const metrics = await request('/metrics')
    assert.strictEqual(metrics.status, 200)
    assert.strictEqual(typeof metrics.body.mem.heapUsed, 'number')
    assert.strictEqual(typeof metrics.body.uptime, 'number')

    assert.deepStrictEqual(await request('/info'), {
      status: 200,
      body: {
        build: packageJson,
        git: { branch: 'main', commit: { id: '1a24c24', time: '2016-06-15T12:00:00.000Z' } }
      }
    })
  }),

  'all info options and a base path': () => withActuator({
    basePath: '/management',
    infoGitMode: 'full',
    infoDateFormat: 'YYYY-MM',
    infoBuildOptions: { environment: 'smoke' }
  }, async (request) => {
    assert.deepStrictEqual(await request('/management/health'), { status: 200, body: { status: 'UP' } })
    assert.strictEqual((await request('/management/metrics')).status, 200)
    assert.strictEqual((await request('/health')).status, 404)

    assert.deepStrictEqual(await request('/management/info'), {
      status: 200,
      body: {
        build: Object.assign({}, packageJson, { environment: 'smoke' }),
        git: {
          branch: 'main',
          commit: {
            id: '1a24c24',
            idFull: '1a24c24f0b6e4d0c9a8e7f6d5c4b3a2918070605',
            time: '2016-06',
            user: { email: 'jane.doe@example.com', name: 'Jane Doe' },
            message: { full: 'Add the smoke test', short: 'Add the smoke test' }
          }
        }
      }
    })
  }),

  'custom endpoints': () => withActuator({
    customEndpoints: [
      { id: 'dependencies', controller: (req, res) => res.json({ database: 'UP' }) },
      { id: '/info', controller: (req, res) => res.json({ custom: true }) }
    ]
  }, async (request) => {
    assert.deepStrictEqual(await request('/dependencies'), { status: 200, body: { database: 'UP' } })
    assert.deepStrictEqual(await request('/info'), { status: 200, body: { custom: true } })
  }),

  'deprecated string option': () => withActuator('/admin', async (request) => {
    assert.deepStrictEqual(await request('/admin/health'), { status: 200, body: { status: 'UP' } })
  })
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

function createProjectDirectory () {
  const directory = fs.mkdtempSync(path.join(os.tmpdir(), 'express-actuator-smoke-'))
  fs.writeFileSync(path.join(directory, 'package.json'), JSON.stringify(packageJson))
  fs.writeFileSync(path.join(directory, 'git.properties'), gitProperties)
  return directory
}

function removeProjectDirectory (directory) {
  fs.unlinkSync(path.join(directory, 'package.json'))
  fs.unlinkSync(path.join(directory, 'git.properties'))
  fs.rmdirSync(directory)
}

async function main () {
  const initialDirectory = process.cwd()
  const projectDirectory = createProjectDirectory()
  process.chdir(projectDirectory)

  let failures = 0
  for (const name of Object.keys(scenarios)) {
    try {
      await scenarios[name]()
      console.log(`ok - ${name}`)
    } catch (err) {
      failures++
      console.log(`not ok - ${name}`)
      console.log(err)
    }
  }

  process.chdir(initialDirectory)
  removeProjectDirectory(projectDirectory)
  process.exitCode = failures > 0 ? 1 : 0
}

main().catch((err) => {
  console.error(err)
  process.exitCode = 1
})
