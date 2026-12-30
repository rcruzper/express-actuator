'use strict'

const fs = require('fs')
const os = require('os')
const path = require('path')

let originalDirectory
let projectDirectory

function use (files) {
  restore()
  originalDirectory = process.cwd()
  projectDirectory = fs.mkdtempSync(path.join(os.tmpdir(), 'express-actuator-'))
  Object.entries(files).forEach(([name, content]) => {
    fs.writeFileSync(path.join(projectDirectory, name), content)
  })
  process.chdir(projectDirectory)
}

function restore () {
  if (projectDirectory === undefined) return
  process.chdir(originalDirectory)
  fs.rmSync(projectDirectory, { recursive: true, force: true })
  projectDirectory = undefined
}

module.exports = { use, restore }
