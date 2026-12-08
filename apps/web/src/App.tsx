import { Navigate, Outlet, Route, Routes } from 'react-router'
import { RedirectIfAuthenticated, RequireAuth } from './auth/RouteGuards.tsx'
import { AboutPage } from './components/pages/AboutPage.tsx'
import { FeedPage } from './components/pages/FeedPage.tsx'
import { LoginPage } from './components/pages/LoginPage.tsx'
import { PostDetailPage } from './components/pages/PostDetailPage.tsx'
import { ProfileEditPage } from './components/pages/ProfileEditPage.tsx'
import { ProfilePage } from './components/pages/ProfilePage.tsx'
import { PublishPage } from './components/pages/PublishPage.tsx'
import { SignupPage } from './components/pages/SignupPage.tsx'
import { AppTemplate } from './components/templates/AppTemplate.tsx'

function AppLayout() {
  return (
    <AppTemplate>
      <Outlet />
    </AppTemplate>
  )
}

function App() {
  return (
    <Routes>
      <Route element={<RedirectIfAuthenticated />}>
        <Route path="/login" element={<LoginPage />} />
        <Route path="/cadastro" element={<SignupPage />} />
      </Route>
      {/* Feed, detalhes e perfis de outros usuários são públicos; publicar e o próprio perfil exigem login. */}
      <Route element={<AppLayout />}>
        <Route path="/" element={<FeedPage />} />
        <Route path="/posts/:id" element={<PostDetailPage />} />
        <Route path="/sobre-nos" element={<AboutPage />} />
        <Route path="/perfil/:id" element={<ProfilePage />} />
        <Route element={<RequireAuth />}>
          <Route path="/publicar" element={<PublishPage />} />
          <Route path="/perfil" element={<ProfilePage />} />
          <Route path="/perfil/editar" element={<ProfileEditPage />} />
        </Route>
      </Route>
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  )
}

export default App
