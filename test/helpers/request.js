'use strict'

const { once } = require('node:events')

async function get (app, path) {
  const server = app.listen(0, '127.0.0.1')
  await once(server, 'listening')

  try {
    const response = await fetch(`http://127.0.0.1:${server.address().port}${path}`)
    const text = await response.text()
    const isJson = response.headers.get('content-type')?.startsWith('application/json')

    return {
      statusCode: response.status,
      headers: Object.fromEntries(response.headers),
      body: isJson ? JSON.parse(text) : text
    }
  } finally {
    await new Promise((resolve) => server.close(resolve))
  }
}

module.exports = { get }
