'use strict'

const fs = require('fs')
const propertiesReader = require('properties-reader')

function createProjectFilesReader () {
  const files = new Map()

  return {
    packageJson: () => readOnce(files, 'package.json', () => JSON.parse(fs.readFileSync('./package.json', 'utf8'))),
    gitProperties: () => readOnce(files, 'git.properties', () => propertiesReader('git.properties'))
  }
}

// Only a file that was read is kept: a missing or invalid file is read again in the next request.
function readOnce (files, name, read) {
  if (!files.has(name)) {
    try {
      files.set(name, read())
    } catch (err) {
      return undefined
    }
  }
  return files.get(name)
}

module.exports = { createProjectFilesReader }
