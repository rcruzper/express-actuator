'use strict'

const { describe, it, beforeEach } = require('node:test')
const assert = require('node:assert/strict')
const request = require('supertest')
const express = require('express')
const actuator = require('../../lib')

let app

async function assertHealthIsUp (path) {
  const res = await request(app).get(path)

  assert.equal(res.statusCode, 200)
  assert.equal(res.headers['content-type'], 'application/json; charset=utf-8')
  assert.equal(res.body.status, 'UP')
}

describe('request basePath as string', function () {
  describe('if is not set', function () {
    beforeEach(function () {
      app = express()
      app.use(actuator())
    })

    it('should return 200 when basePath not requested', async function () {
      await assertHealthIsUp('/health')
    })

    it('should return 404 when basePath requested', async function () {
      const res = await request(app).get('/management/health')

      assert.equal(res.statusCode, 404)
    })
  })

  describe('if it is set', function () {
    beforeEach(function () {
      app = express()
      app.use(actuator('/management'))
    })

    it('should return 200 when basePath requested', async function () {
      await assertHealthIsUp('/management/health')
    })

    it('should return 404 when basePath not requested', async function () {
      const res = await request(app).get('/health')

      assert.equal(res.statusCode, 404)
    })

    for (const path of ['/management/info', '/management/metrics']) {
      it(`should return 200 when ${path} is requested`, async function () {
        const res = await request(app).get(path)

        assert.equal(res.statusCode, 200)
      })
    }

    it('should return 200 when basePath is empty', async function () {
      app.use(actuator(''))

      await assertHealthIsUp('/health')
    })

    it('should return 200 when basePath doesn\'t have slash', async function () {
      app.use(actuator('management'))

      await assertHealthIsUp('/management/health')
    })
  })
})
