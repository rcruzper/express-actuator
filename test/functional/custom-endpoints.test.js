'use strict'

const request = require('supertest')
const express = require('express')
const expect = require('chai').expect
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

    const custom = await request(app).get('/dependencies')
    expect(custom.statusCode).to.equal(200)
    expect(custom.body).to.deep.equal({ database: 'UP' })

    const health = await request(app).get('/health')
    expect(health.statusCode).to.equal(200)
    expect(health.body).to.deep.equal({ status: 'UP' })
  })

  it('should add the missing slash to the id', async function () {
    const app = appWithCustomEndpoints([{ id: 'dependencies', controller: respondWith({ database: 'UP' }) }])

    const res = await request(app).get('/dependencies')
    expect(res.statusCode).to.equal(200)
    expect(res.body).to.deep.equal({ database: 'UP' })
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

      const res = await request(app).get(path)
      expect(res.statusCode).to.equal(200)
      expect(res.body).to.deep.equal({ custom: true })
    })
  }
})
