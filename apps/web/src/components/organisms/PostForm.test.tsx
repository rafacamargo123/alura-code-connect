import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import * as posts from '../../services/postsService.ts'
import type { PostDetail } from '../../services/postsService.ts'
import { ApiError } from '../../services/http.ts'
import { PostForm } from './PostForm.tsx'

vi.mock('../../services/postsService.ts')

const created = { id: 'p1' } as PostDetail

async function fillRequired() {
  await userEvent.type(screen.getByLabelText('Nome do projeto'), 'React zero to hero')
  await userEvent.type(screen.getByLabelText('Descrição'), 'Um projeto')
}

describe('PostForm', () => {
  beforeEach(() => vi.resetAllMocks())

  it('publishes the post with the fields, tags and the uploaded image key', async () => {
    vi.mocked(posts.uploadImage).mockResolvedValue({ key: 'posts/a.png', url: 'http://files/posts/a.png' })
    vi.mocked(posts.createPost).mockResolvedValue(created)
    const onCreated = vi.fn()
    render(<PostForm onCreated={onCreated} onDiscard={() => {}} />)

    await fillRequired()
    await userEvent.type(screen.getByLabelText('Código'), 'const a = 1')
    await userEvent.type(screen.getByLabelText('Tags'), 'React{Enter}')
    await userEvent.upload(
      screen.getByLabelText('Selecionar imagem do projeto'),
      new File(['x'], 'image_projeto.png', { type: 'image/png' }),
    )
    expect(await screen.findByText('image_projeto.png')).toBeInTheDocument()
    expect(screen.getByAltText('Pré-visualização da imagem do projeto')).toHaveAttribute('src', 'http://files/posts/a.png')

    await userEvent.click(screen.getByRole('button', { name: 'Publicar' }))

    expect(posts.createPost).toHaveBeenCalledWith({
      title: 'React zero to hero',
      description: 'Um projeto',
      code: 'const a = 1',
      tags: ['React'],
      thumbnailKey: 'posts/a.png',
    })
    expect(onCreated).toHaveBeenCalledWith(created)
  })

  it('publishes without an image, showing the placeholder', async () => {
    vi.mocked(posts.createPost).mockResolvedValue(created)
    render(<PostForm onCreated={() => {}} onDiscard={() => {}} />)
    expect(screen.getByRole('img', { name: 'Post sem imagem' })).toBeInTheDocument()

    await fillRequired()
    await userEvent.click(screen.getByRole('button', { name: 'Publicar' }))

    expect(posts.createPost).toHaveBeenCalledWith({
      title: 'React zero to hero',
      description: 'Um projeto',
      code: undefined,
      tags: [],
      thumbnailKey: undefined,
    })
  })

  it('removes the chosen image', async () => {
    vi.mocked(posts.uploadImage).mockResolvedValue({ key: 'posts/a.png', url: 'http://files/posts/a.png' })
    render(<PostForm onCreated={() => {}} onDiscard={() => {}} />)
    await userEvent.upload(screen.getByLabelText('Selecionar imagem do projeto'), new File(['x'], 'a.png', { type: 'image/png' }))
    await userEvent.click(await screen.findByRole('button', { name: 'Remover imagem' }))
    expect(screen.queryByText('a.png')).not.toBeInTheDocument()
    expect(screen.getByRole('img', { name: 'Post sem imagem' })).toBeInTheDocument()
  })

  it('shows an upload error', async () => {
    vi.mocked(posts.uploadImage).mockRejectedValue(new ApiError({ status: 422, title: 'Unprocessable' }))
    render(<PostForm onCreated={() => {}} onDiscard={() => {}} />)
    await userEvent.upload(screen.getByLabelText('Selecionar imagem do projeto'), new File(['x'], 'a.gif', { type: 'image/gif' }), {
      applyAccept: false,
    })
    expect(await screen.findByRole('alert')).toHaveTextContent('PNG, JPEG ou WebP')
  })

  it('shows a publishing error and lets the user try again', async () => {
    vi.mocked(posts.createPost).mockRejectedValue(new ApiError({ status: 500, title: 'Server error' }))
    render(<PostForm onCreated={() => {}} onDiscard={() => {}} />)
    await fillRequired()
    await userEvent.click(screen.getByRole('button', { name: 'Publicar' }))
    expect(await screen.findByRole('alert')).toHaveTextContent('Não foi possível publicar o post.')
    expect(screen.getByRole('button', { name: 'Publicar' })).toBeEnabled()
  })

  it('discards', async () => {
    const onDiscard = vi.fn()
    render(<PostForm onCreated={() => {}} onDiscard={onDiscard} />)
    await userEvent.click(screen.getByRole('button', { name: 'Descartar' }))
    expect(onDiscard).toHaveBeenCalledOnce()
  })
})
