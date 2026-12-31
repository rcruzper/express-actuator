'use strict'

const { describe, it, beforeEach } = require('node:test')
const assert = require('node:assert/strict')
const { get } = require('../helpers/request')
const express = require('express')
const actuator = require('../../lib')

let app

describe('health endpoint', function () {
  beforeEach(function () {
    app = express()
    app.use(actuator())
  })

  it('returns the status UP', async function () {
    const res = await get(app, '/health')

    assert.equal(res.statusCode, 200)
    assert.equal(res.headers['content-type'], 'application/json; charset=utf-8')
    assert.equal(res.body.status, 'UP')
  })
})
