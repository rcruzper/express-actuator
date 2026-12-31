'use strict'

const { describe, it, beforeEach } = require('node:test')
const assert = require('node:assert/strict')
const { get } = require('../helpers/request')
const express = require('express')
const actuator = require('../../lib')

let app

describe('metrics endpoint', function () {
  beforeEach(function () {
    app = express()
    app.use(actuator())
  })

  it('returns the memory usage and the uptime', async function () {
    const res = await get(app, '/metrics')

    assert.equal(res.statusCode, 200)
    assert.equal(res.headers['content-type'], 'application/json; charset=utf-8')
    assert.equal(typeof res.body.mem.external, 'number')
    assert.equal(typeof res.body.mem.heapTotal, 'number')
    assert.equal(typeof res.body.mem.heapUsed, 'number')
    assert.equal(typeof res.body.mem.rss, 'number')
    assert.equal(typeof res.body.uptime, 'number')
  })
})
