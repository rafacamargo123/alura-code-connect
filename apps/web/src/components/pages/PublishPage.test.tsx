import { screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { Route, Routes } from 'react-router'
import * as posts from '../../services/postsService.ts'
import type { PostDetail } from '../../services/postsService.ts'
import { renderWithProviders } from '../../test/renderWithProviders.tsx'
import { PublishPage } from './PublishPage.tsx'

vi.mock('../../services/postsService.ts')

function renderPage() {
  return renderWithProviders(
    <Routes>
      <Route path="/publicar" element={<PublishPage />} />
      <Route path="/" element={<p>feed route</p>} />
      <Route path="/posts/:id" element={<p>post route</p>} />
    </Routes>,
    { route: '/publicar' },
  )
}

describe('PublishPage', () => {
  beforeEach(() => vi.resetAllMocks())

  it('renders the new project form', () => {
    renderPage()
    expect(screen.getByRole('heading', { name: 'Novo projeto' })).toBeInTheDocument()
    expect(screen.getByLabelText('Nome do projeto')).toBeInTheDocument()
  })

  it('goes to the new post after publishing', async () => {
    vi.mocked(posts.createPost).mockResolvedValue({ id: 'p9' } as PostDetail)
    renderPage()
    await userEvent.type(screen.getByLabelText('Nome do projeto'), 'Meu projeto')
    await userEvent.type(screen.getByLabelText('Descrição'), 'Descrição')
    await userEvent.click(screen.getByRole('button', { name: 'Publicar' }))
    expect(await screen.findByText('post route')).toBeInTheDocument()
  })

  it('goes back to the feed when discarding', async () => {
    renderPage()
    await userEvent.click(screen.getByRole('button', { name: 'Descartar' }))
    expect(await screen.findByText('feed route')).toBeInTheDocument()
  })
})
