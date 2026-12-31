'use strict'

const { describe, it } = require('node:test')
const assert = require('node:assert/strict')
const { get } = require('../helpers/request')
const express = require('express')
const actuator = require('../../lib')

function appWithCustomEndpoints (customEndpoints) {
  const app = express()
  app.use(actuator({ customEndpoints }))
  return app
}

function respondWith (body) {
  return (req, res) => res.json(body)
}

describe('custom endpoints', function () {
  it('should respond on the id of the custom endpoint and keep the default endpoints', async function () {
    const app = appWithCustomEndpoints([{ id: '/dependencies', controller: respondWith({ database: 'UP' }) }])

    const custom = await get(app, '/dependencies')
    assert.equal(custom.statusCode, 200)
    assert.deepEqual(custom.body, { database: 'UP' })

    const health = await get(app, '/health')
    assert.equal(health.statusCode, 200)
    assert.deepEqual(health.body, { status: 'UP' })
  })

  it('should respond on the base path and the id', async function () {
    const app = express()
    app.use(actuator({ basePath: '/management', customEndpoints: [{ id: 'dependencies', controller: respondWith({ database: 'UP' }) }] }))

    const res = await get(app, '/management/dependencies')
    assert.equal(res.statusCode, 200)
    assert.deepEqual(res.body, { database: 'UP' })
  })

  it('should add the missing slash to the id', async function () {
    const app = appWithCustomEndpoints([{ id: 'dependencies', controller: respondWith({ database: 'UP' }) }])

    const res = await get(app, '/dependencies')
    assert.equal(res.statusCode, 200)
    assert.deepEqual(res.body, { database: 'UP' })
  })

  const replacedEndpoints = [
    { id: '/info', path: '/info' },
    { id: 'info', path: '/info' },
    { id: '/metrics', path: '/metrics' },
    { id: '/health', path: '/health' }
  ]

  for (const { id, path } of replacedEndpoints) {
    it(`should replace the default endpoint when the id is ${id}`, async function () {
      const app = appWithCustomEndpoints([{ id, controller: respondWith({ custom: true }) }])

      const res = await get(app, path)
      assert.equal(res.statusCode, 200)
      assert.deepEqual(res.body, { custom: true })
    })
  }
})
