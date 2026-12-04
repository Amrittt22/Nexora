import { createServer } from 'node:http'
import app from './app.js'
import { initializeRealtime } from './config/realtime.js'

const PORT = Number(process.env.PORT ?? 4000)

const httpServer = createServer(app)

// Attach Socket.IO to the same HTTP server used by Express.
initializeRealtime(httpServer)

// Start the application.
httpServer.listen(PORT, () => {
  console.log(`Nexora API and Realtime server running on port ${PORT}`)
})

// Handle server startup/runtime errors.
httpServer.on('error', (error) => {
  console.error('Nexora server error:', error)
  process.exit(1)
})
