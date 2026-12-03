import dotenv from 'dotenv'

dotenv.config()
dotenv.config({ path: '.env.development', override: true })
process.env.NODE_ENV = 'development'

await import('./server.js')
