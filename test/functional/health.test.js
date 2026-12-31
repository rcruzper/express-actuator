'use strict'

const { describe, it, beforeEach } = require('node:test')
const assert = require('node:assert/strict')
const request = require('supertest')
const express = require('express')
const actuator = require('../../lib')

let app

describe('GET /health', function () {
  beforeEach(function () {
    app = express()
    app.use(actuator())
  })

  it('should return status UP', async function () {
    const res = await request(app).get('/health')

    assert.equal(res.statusCode, 200)
    assert.equal(res.headers['content-type'], 'application/json; charset=utf-8')
    assert.equal(res.body.status, 'UP')
  })
})
