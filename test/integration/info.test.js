'use strict'

const { describe, it, beforeEach, afterEach } = require('node:test')
const assert = require('node:assert/strict')
const fs = require('fs')
const { get } = require('../helpers/request')
const express = require('express')
const actuator = require('../../lib')
const projectFiles = require('../helpers/project-files')

let app

describe('info endpoint', function () {
  beforeEach(function () {
    app = express()
    app.use(actuator())
  })

  afterEach(function () {
    projectFiles.restore()
  })

  it('returns only the build when git.properties does not exist', async function () {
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

  it('returns no build and no git information when package.json and git.properties do not exist', async function () {
    projectFiles.use({})

    const res = await get(app, '/info')

    assert.equal(res.statusCode, 200)
    assert.equal(res.headers['content-type'], 'application/json; charset=utf-8')
    assert.deepEqual(res.body, {})
  })

  for (const [description, content] of [['empty', ''], ['not valid JSON', '{']]) {
    it(`returns no build when package.json is ${description}`, async function () {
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

  it('returns the build and the git information when package.json and git.properties exist', async function () {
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

  it('does not read package.json and git.properties again after the first request', async function () {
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

  it('returns a commit id like 296e115 as text, not as a number', async function () {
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

describe('info endpoint with infoGitMode', function () {
  beforeEach(function () {
    app = express()
  })

  afterEach(function () {
    projectFiles.restore()
  })

  it('returns the full git information when infoGitMode is full', async function () {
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

  it('returns no git information when infoGitMode is unknown', async function () {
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

describe('info endpoint with infoDateFormat', function () {
  beforeEach(function () {
    app = express()
  })

  afterEach(function () {
    projectFiles.restore()
  })

  it('formats the commit time with infoDateFormat', async function () {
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

describe('info endpoint with infoBuildOptions', function () {
  beforeEach(function () {
    app = express()
  })

  afterEach(function () {
    projectFiles.restore()
  })

  it('adds infoBuildOptions to the build', async function () {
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

  it('ignores infoBuildOptions when it is not an object', async function () {
    projectFiles.use({
      'package.json': '{"name":"testName","description":"testDescription","version":"1.0.0"}'
    })

    app.use(actuator({ infoBuildOptions: 'text' }))

    const res = await get(app, '/info')

    assert.deepEqual(res.body.build, { name: 'testName', description: 'testDescription', version: '1.0.0' })
  })
})

describe('info endpoint with two actuator instances', function () {
  afterEach(function () {
    projectFiles.restore()
  })

  it('keeps the options of each instance separate', async function () {
    projectFiles.use({
      'package.json': '{"name":"testName","description":"testDescription","version":"1.0.0"}',
      'git.properties': 'git.branch=master\ngit.commit.id.abbrev=296e115\n' +
        'git.commit.id=296e115fe6285fea65ba81ea39d71d5b75f9ade0\n' +
        'git.commit.user.email=user@email.com\ngit.commit.user.name=User Name\n' +
        'git.commit.message.full=first commit\ngit.commit.message.short=first commit\n' +
        'git.commit.time=2016-11-18T13:16:39'
    })
    app = express()
    app.use(actuator({ basePath: '/simple' }))
    app.use(actuator({
      basePath: '/full',
      infoGitMode: 'full',
      infoDateFormat: 'YYYY-MM-DD',
      infoBuildOptions: { environment: 'full' }
    }))

    const simple = await get(app, '/simple/info')
    const full = await get(app, '/full/info')

    assert.deepEqual(simple.body, {
      build: { name: 'testName', description: 'testDescription', version: '1.0.0' },
      git: { branch: 'master', commit: { id: '296e115', time: '2016-11-18T13:16:39' } }
    })
    assert.equal(full.body.build.environment, 'full')
    assert.equal(full.body.git.commit.idFull, '296e115fe6285fea65ba81ea39d71d5b75f9ade0')
    assert.equal(full.body.git.commit.time, '2016-11-18')
  })
})
