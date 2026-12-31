'use strict'

const dayjs = require('dayjs')

function buildInfo (packageJson, buildOptions) {
  if (packageJson === undefined) {
    return undefined
  }

  return Object.assign({
    name: packageJson.name,
    description: packageJson.description,
    version: packageJson.version
  }, buildOptions === Object(buildOptions) ? buildOptions : {})
}

function gitInfo (properties, gitMode, dateFormat) {
  if (properties === undefined) {
    return undefined
  }

  const time = dateFormat
    ? dayjs(properties.get('git.commit.time')).format(dateFormat)
    : properties.get('git.commit.time')

  if (gitMode === 'simple') {
    return {
      branch: properties.get('git.branch'),
      commit: {
        id: properties.getRaw('git.commit.id.abbrev'),
        time
      }
    }
  }

  if (gitMode === 'full') {
    return {
      branch: properties.get('git.branch'),
      commit: {
        id: properties.getRaw('git.commit.id.abbrev'),
        idFull: properties.get('git.commit.id'),
        time,
        user: {
          email: properties.get('git.commit.user.email'),
          name: properties.get('git.commit.user.name')
        },
        message: {
          full: properties.get('git.commit.message.full'),
          short: properties.get('git.commit.message.short')
        }
      }
    }
  }

  return undefined
}

module.exports = { buildInfo, gitInfo }
