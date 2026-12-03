import dotenv from 'dotenv'
import { defineConfig } from '@prisma/prisma7/config'

dotenv.config({ path: '.env.development', override: true })

export default defineConfig({
  schema: 'prisma/schema.prisma',
  migrations: {
    path: 'prisma/migrations',
  },
  datasource: {
    url: process.env.DATABASE_URL,
  },
})
