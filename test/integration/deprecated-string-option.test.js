'use strict'

const { describe, it, afterEach } = require('node:test')
const assert = require('node:assert/strict')
const { spawnSync } = require('node:child_process')
const { get } = require('../helpers/request')
const projectFiles = require('../helpers/project-files')
const express = require('express')
const actuator = require('../../lib')

const deprecationMessage = '[express-actuator] Parameter must be an object. Support for string will be removed in the next major release.'

function appWithActuator (options) {
  const app = express()
  app.use(actuator(options))
  return app
}

// util.deprecate warns only once in each process, so each check runs in a new process.
function warningsOf (options) {
  const script = `require(${JSON.stringify(require.resolve('../../lib'))})(${JSON.stringify(options)})`
  return spawnSync(process.execPath, ['-e', script], { encoding: 'utf8' }).stderr
}

describe('deprecated string option', function () {
  afterEach(function () {
    projectFiles.restore()
  })

  it('should serve the endpoints under the base path of the string', async function () {
    const app = appWithActuator('/management')

    for (const endpoint of ['/health', '/info', '/metrics']) {
      const res = await get(app, '/management' + endpoint)
      assert.equal(res.statusCode, 200, endpoint)
    }
    assert.equal((await get(app, '/health')).statusCode, 404)
  })

  it('should add the missing leading slash to the base path', async function () {
    const app = appWithActuator('management')

    const res = await get(app, '/management/health')

    assert.equal(res.statusCode, 200)
  })

  it('should serve the endpoints on the root when the string is empty', async function () {
    const app = appWithActuator('')

    const res = await get(app, '/health')

    assert.equal(res.statusCode, 200)
  })

  it('should not return git information in /info', async function () {
    projectFiles.use({
      'package.json': '{"name":"testName","description":"testDescription","version":"1.0.0"}',
      'git.properties': 'git.branch=master\ngit.commit.id.abbrev=1a24c24\ngit.commit.time=2016-11-18T13:16:39.000Z'
    })
    const app = appWithActuator('/management')

    const res = await get(app, '/management/info')

    assert.deepEqual(res.body, {
      build: { name: 'testName', description: 'testDescription', version: '1.0.0' }
    })
  })

  it('should show a deprecation warning', function () {
    assert.ok(warningsOf('/management').includes(`DeprecationWarning: ${deprecationMessage}`))
  })

  it('should not show a deprecation warning with the options object', function () {
    assert.doesNotMatch(warningsOf({ basePath: '/management' }), /DeprecationWarning/)
  })
})
