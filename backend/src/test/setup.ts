import { getTestDatabaseUrl } from '../config/test-database.js'

process.env.NODE_ENV = 'test'

// Keep module-level Supabase clients pointed at a local, non-routable test URL.
// Integration tests mock Supabase auth and invitation calls at their boundaries.
process.env.SUPABASE_URL = 'http://127.0.0.1:54321'
process.env.SUPABASE_PUBLISHABLE_KEY = 'test-only-publishable-key'
process.env.SUPABASE_SECRET_KEY = 'test-only-secret-key'
process.env.FRONTEND_URL = 'http://localhost:5173'

getTestDatabaseUrl()
