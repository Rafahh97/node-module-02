import type { Knex } from "knex"
import pkg from 'knex'
import { env } from './env/index.js'
const { knex: setupKnex } = pkg

export const config: Knex.Config = {
  client: 'sqlite3',
  connection: {
    filename: env.DATABASE_URL
  },
  useNullAsDefault: true,
  migrations: {
    extension: 'ts',
    directory: './db/migrations'
  }
}

export const knex = setupKnex(config)
