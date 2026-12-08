import { useNavigate } from 'react-router'
import { PostForm } from '../organisms/PostForm.tsx'

/** Criação de post (rota protegida por `RequireAuth`). */
export function PublishPage() {
  const navigate = useNavigate()
  return (
    <section className="rounded-lg bg-surface p-4 md:p-8">
      <PostForm onCreated={(post) => void navigate(`/posts/${post.id}`)} onDiscard={() => void navigate('/')} />
    </section>
  )
}
