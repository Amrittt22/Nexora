import { StrictMode } from 'react'
import ReactDOM from 'react-dom/client'
import App from './app/App'
import { AuthProvider } from './features/auth/AuthContext'
import './styles.css'

const rootElement = document.getElementById('root')

if (!rootElement) {
  throw new Error('Root element #root was not found in index.html')
}

document.documentElement.classList.add('dark')
document.documentElement.dataset.theme = 'dark'
document.querySelector('meta[name="theme-color"]')?.setAttribute('content', '#0b1014')

ReactDOM.createRoot(rootElement).render(
  <StrictMode>
    <AuthProvider>
      <App />
    </AuthProvider>
  </StrictMode>,
)
