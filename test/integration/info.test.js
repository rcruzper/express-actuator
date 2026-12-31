'use strict'

const { describe, it, beforeEach, afterEach } = require('node:test')
const assert = require('node:assert/strict')
const fs = require('fs')
const { get } = require('../helpers/request')
const express = require('express')
const actuator = require('../../lib')
const projectFiles = require('../helpers/project-files')

let app

describe('GET /info', function () {
  beforeEach(function () {
    app = express()
    app.use(actuator())
  })

  afterEach(function () {
    projectFiles.restore()
  })

  it('should return build when package.json exists and git.properties doesn\'t', async function () {
    projectFiles.use({
      './package.json': '{"name":"testName","description":"testDescription","version":"1.0.0"}'
    })

    const res = await get(app, '/info')

    assert.equal(res.statusCode, 200)
    assert.equal(res.headers['content-type'], 'application/json; charset=utf-8')
    assert.equal(res.body.build.name, 'testName')
    assert.equal(res.body.build.description, 'testDescription')
    assert.equal(res.body.build.version, '1.0.0')
    assert.equal(res.body.git, undefined)
  })

  it('should not return build and git when package.json and git.properties do not exist', async function () {
    projectFiles.use({})

    const res = await get(app, '/info')

    assert.equal(res.statusCode, 200)
    assert.equal(res.headers['content-type'], 'application/json; charset=utf-8')
    assert.deepEqual(res.body, {})
  })

  for (const [description, content] of [['empty', ''], ['not valid JSON', '{']]) {
    it(`should not return build when package.json is ${description}`, async function () {
      projectFiles.use({
        'package.json': content,
        'git.properties': 'git.branch=master\ngit.commit.id.abbrev=1a24c24\ngit.commit.time=2016-11-18T13:16:39.000Z'
      })

      const res = await get(app, '/info')

      assert.equal(res.statusCode, 200)
      assert.equal(res.body.build, undefined)
      assert.equal(res.body.git.branch, 'master')
    })
  }

  it('should return build and git when package.json and git.properties exists', async function () {
    projectFiles.use({
      'package.json': '{"name":"testName","description":"testDescription","version":"1.0.0"}',
      'git.properties': 'git.branch=master\ngit.commit.id.abbrev=1a24c24\ngit.commit.time=2016-11-18T13:16:39.000Z'
    })

    const res = await get(app, '/info')

    assert.equal(res.statusCode, 200)
    assert.equal(res.headers['content-type'], 'application/json; charset=utf-8')
    assert.equal(res.body.build.name, 'testName')
    assert.equal(res.body.build.description, 'testDescription')
    assert.equal(res.body.build.version, '1.0.0')
    assert.equal(res.body.git.branch, 'master')
    assert.equal(res.body.git.commit.id, '1a24c24')
    assert.equal(res.body.git.commit.time, '2016-11-18T13:16:39.000Z')
  })

  it('should not read package.json and git.properties again after the first request', async function () {
    projectFiles.use({
      'package.json': '{"name":"testName","description":"testDescription","version":"1.0.0"}',
      'git.properties': 'git.branch=master\ngit.commit.id.abbrev=1a24c24\ngit.commit.time=2016-11-18T13:16:39.000Z'
    })
    const first = await get(app, '/info')

    fs.writeFileSync('package.json', '{"name":"testName","description":"testDescription","version":"2.0.0"}')
    fs.writeFileSync('git.properties', 'git.branch=develop\ngit.commit.id.abbrev=2b35d35\ngit.commit.time=2017-01-01T00:00:00.000Z')
    const second = await get(app, '/info')

    assert.equal(first.body.build.version, '1.0.0')
    assert.equal(first.body.git.branch, 'master')
    assert.deepEqual(second.body, first.body)
  })

  it('should return commit.id as string when short commit id has an e', async function () {
    projectFiles.use({
      'package.json': '{"name":"testName","description":"testDescription","version":"1.0.0"}',
      'git.properties': 'git.branch=master\ngit.commit.id.abbrev=296e115\ngit.commit.time=2016-11-18T13:16:39.000Z'
    })

    const res = await get(app, '/info')

    assert.equal(res.statusCode, 200)
    assert.equal(res.headers['content-type'], 'application/json; charset=utf-8')
    assert.equal(res.body.build.name, 'testName')
    assert.equal(res.body.build.description, 'testDescription')
    assert.equal(res.body.build.version, '1.0.0')
    assert.equal(res.body.git.branch, 'master')
    assert.equal(res.body.git.commit.id, '296e115')
    assert.equal(res.body.git.commit.time, '2016-11-18T13:16:39.000Z')
  })
})

describe('GET /info with infoGitMode', function () {
  beforeEach(function () {
    app = express()
  })

  afterEach(function () {
    projectFiles.restore()
  })

  it('should return git full information when infoGitMode is full', async function () {
    projectFiles.use({
      'package.json': '{"name":"testName","description":"testDescription","version":"1.0.0"}',
      'git.properties': 'git.commit.id.abbrev=296e115\n' +
                'git.commit.user.email=user@email.com\n' +
                'git.commit.message.full=first commit\n' +
                'git.commit.id=296e115fe6285fea65ba81ea39d71d5b75f9ade0\n' +
                'git.commit.message.short=first commit\n' +
                'git.commit.user.name=User Name\n' +
                'git.branch=master\n' +
                'git.commit.time=2016-11-18T13:16:39.000Z'
    })

    app.use(actuator({ infoGitMode: 'full' }))

    const res = await get(app, '/info')

    assert.equal(res.statusCode, 200)
    assert.equal(res.headers['content-type'], 'application/json; charset=utf-8')
    assert.equal(res.body.build.name, 'testName')
    assert.equal(res.body.build.description, 'testDescription')
    assert.equal(res.body.build.version, '1.0.0')
    assert.equal(res.body.git.commit.id, '296e115')
    assert.equal(res.body.git.commit.user.email, 'user@email.com')
    assert.equal(res.body.git.commit.message.full, 'first commit')
    assert.equal(res.body.git.commit.idFull, '296e115fe6285fea65ba81ea39d71d5b75f9ade0')
    assert.equal(res.body.git.commit.message.short, 'first commit')
    assert.equal(res.body.git.commit.user.name, 'User Name')
    assert.equal(res.body.git.branch, 'master')
    assert.equal(res.body.git.commit.time, '2016-11-18T13:16:39.000Z')
  })

  it('should not return git information when infoGitMode not exists', async function () {
    projectFiles.use({
      'package.json': '{"name":"testName","description":"testDescription","version":"1.0.0"}',
      'git.properties': 'git.commit.id.abbrev=296e115\n' +
        'git.commit.user.email=user@email.com\n' +
        'git.commit.message.full=first commit\n' +
        'git.commit.id=296e115fe6285fea65ba81ea39d71d5b75f9ade0\n' +
        'git.commit.message.short=first commit\n' +
        'git.commit.user.name=User Name\n' +
        'git.branch=master\n' +
        'git.commit.time=2016-11-18T13:16:39.000Z'
    })

    app.use(actuator({ infoGitMode: 'notexists' }))

    const res = await get(app, '/info')

    assert.equal(res.statusCode, 200)
    assert.equal(res.headers['content-type'], 'application/json; charset=utf-8')
    assert.equal(res.body.build.name, 'testName')
    assert.equal(res.body.build.description, 'testDescription')
    assert.equal(res.body.build.version, '1.0.0')
  })
})

describe('GET /info with infoDateFormat', function () {
  beforeEach(function () {
    app = express()
  })

  afterEach(function () {
    projectFiles.restore()
  })

  it('should return git time formatted when infoDateFormat is defined', async function () {
    projectFiles.use({
      'package.json': '{"name":"testName","description":"testDescription","version":"1.0.0"}',
      // Without a time zone, the commit time is the same date in every time zone of the test machine.
      'git.properties': 'git.branch=master\ngit.commit.id.abbrev=1a24c24\ngit.commit.time=2016-11-18T13:16:39'
    })

    app.use(actuator({ infoDateFormat: 'YYYY-MM-DD' }))

    const res = await get(app, '/info')

    assert.equal(res.statusCode, 200)
    assert.equal(res.headers['content-type'], 'application/json; charset=utf-8')
    assert.equal(res.body.build.name, 'testName')
    assert.equal(res.body.build.description, 'testDescription')
    assert.equal(res.body.build.version, '1.0.0')
    assert.equal(res.body.git.branch, 'master')
    assert.equal(res.body.git.commit.id, '1a24c24')
    assert.equal(res.body.git.commit.time, '2016-11-18')
  })
})

describe('GET /info with infoBuildOptions', function () {
  beforeEach(function () {
    app = express()
  })

  afterEach(function () {
    projectFiles.restore()
  })

  it('should return build with added infoBuildOptions information when defined', async function () {
    projectFiles.use({
      'package.json': '{"name":"testName","description":"testDescription","version":"1.0.0"}'
    })

    app.use(actuator({
      infoBuildOptions: {
        test: 'test'
      }
    }))

    const res = await get(app, '/info')

    assert.equal(res.statusCode, 200)
    assert.equal(res.headers['content-type'], 'application/json; charset=utf-8')
    assert.equal(res.body.build.name, 'testName')
    assert.equal(res.body.build.description, 'testDescription')
    assert.equal(res.body.build.version, '1.0.0')
    assert.equal(res.body.build.test, 'test')
  })

  it('should ignore infoBuildOptions when it is not an object', async function () {
    projectFiles.use({
      'package.json': '{"name":"testName","description":"testDescription","version":"1.0.0"}'
    })

    app.use(actuator({ infoBuildOptions: 'text' }))

    const res = await get(app, '/info')

    assert.deepEqual(res.body.build, { name: 'testName', description: 'testDescription', version: '1.0.0' })
  })
})
