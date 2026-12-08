import { LoginPage } from './components/pages/LoginPage.tsx'
import { SignupPage } from './components/pages/SignupPage.tsx'

function App() {
  return window.location.pathname === '/cadastro' ? <SignupPage /> : <LoginPage />
}

export default App
