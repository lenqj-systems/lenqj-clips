import { existsSync } from 'node:fs'
import path from 'node:path'
import { serve } from '@hono/node-server'
import { createApp } from './app.ts'
import { ConfigError, readConfig, type Config } from './config.ts'
import { MINUTE } from './lib/clock.ts'
import { createServices } from './services.ts'

const root = path.resolve(import.meta.dirname, '..')

function settings(): Config {
  try {
    return readConfig(process.env, root)
  } catch (error) {
    if (!(error instanceof ConfigError)) throw error
    console.error(error.message)
    process.exit(1)
  }
}

const config = settings()
const services = createServices({ config })
const { log } = services

const server = serve({ fetch: createApp(services).fetch, hostname: config.host, port: config.port }, ({ port }) => {
  log.info(`LENQJ is on ${config.publicUrl.origin} (listening on ${config.host}:${port})`)
  if (!existsSync(path.join(config.siteDir, 'index.html'))) log.info(`No built site in ${config.siteDir}: only the API answers.`)
})
server.on('error', (error) => {
  log.error('The server could not start.', error)
  process.exit(1)
})
if ('requestTimeout' in server) {
  // A part of a demo can take longer than Node's five minutes on a slow line.
  server.requestTimeout = 30 * MINUTE
}

const sweeping = setInterval(() => {
  services.sweep().catch((error: unknown) => log.error('Housekeeping failed.', error))
}, MINUTE)

/** Lets answers on their way finish, then closes the database. A second signal does not wait. */
function stop(): void {
  process.once('SIGINT', () => process.exit(1))
  process.once('SIGTERM', () => process.exit(1))
  clearInterval(sweeping)
  const close = () => {
    services.db.close()
    process.exit(0)
  }
  server.close(close)
  // Open event lines never end on their own.
  setTimeout(close, 3000).unref()
}
process.once('SIGINT', stop)
process.once('SIGTERM', stop)
// engine/one_pc.py starts the server this way and holds the other end of its input. That closes when the program
// stops, whatever stopped it, so the server never stays behind on its own.
if (process.argv.includes('--until-input-ends')) process.stdin.once('end', stop).resume()
