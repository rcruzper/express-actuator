'use strict'

const { describe, it } = require('node:test')
const assert = require('node:assert/strict')
const { get } = require('../helpers/request')
const express = require('express')
const actuator = require('../../lib')

function appWithActuator (options) {
  const app = express()
  app.use(actuator(options))
  return app
}

async function assertEndpointsRespond (app, basePath) {
  for (const endpoint of ['/health', '/info', '/metrics']) {
    const res = await get(app, basePath + endpoint)
    assert.equal(res.statusCode, 200, basePath + endpoint)
  }
}

describe('base path', function () {
  it('serves the endpoints under the base path', async function () {
    const app = appWithActuator({ basePath: '/management' })

    await assertEndpointsRespond(app, '/management')
  })

  it('does not serve the endpoints outside the base path', async function () {
    const app = appWithActuator({ basePath: '/management' })

    const res = await get(app, '/health')

    assert.equal(res.statusCode, 404)
  })

  it('adds the missing leading slash to the base path', async function () {
    const app = appWithActuator({ basePath: 'management' })

    await assertEndpointsRespond(app, '/management')
  })

  it('serves the endpoints on the root when the base path is empty', async function () {
    const app = appWithActuator({ basePath: '' })

    await assertEndpointsRespond(app, '')
  })

  it('serves the endpoints on the root and ignores unknown options', async function () {
    const app = appWithActuator({ unknownData: 'data' })

    await assertEndpointsRespond(app, '')
  })
})
