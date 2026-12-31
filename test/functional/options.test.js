'use strict'

const { describe, it, beforeEach } = require('node:test')
const assert = require('node:assert/strict')
const { get } = require('../helpers/request')
const express = require('express')
const actuator = require('../../lib')

let app

describe('request basePath within options', function () {
  async function assertHealthIsUp (path) {
    const res = await get(app, path)

    assert.equal(res.statusCode, 200)
    assert.equal(res.headers['content-type'], 'application/json; charset=utf-8')
    assert.equal(res.body.status, 'UP')
  }

  beforeEach(function () {
    app = express()
  })

  it('should return 200 when options has basePath set', async function () {
    const options = {
      basePath: '/management'
    }

    app.use(actuator(options))
    await assertHealthIsUp('/management/health')
  })

  it('should add the missing leading slash to basePath', async function () {
    app.use(actuator({ basePath: 'management' }))

    await assertHealthIsUp('/management/health')
  })

  it('should return 200 when options has unknown data', async function () {
    const options = {
      unknownData: 'data'
    }

    app.use(actuator(options))
    await assertHealthIsUp('/health')
  })
})
