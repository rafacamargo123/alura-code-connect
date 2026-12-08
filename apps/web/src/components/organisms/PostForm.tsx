import { useRef, useState, type ChangeEvent, type FormEvent } from 'react'
import { getPostErrorMessage } from '../../services/postErrors.ts'
import { createPost, uploadImage, type PostDetail } from '../../services/postsService.ts'
import { Button } from '../atoms/Button.tsx'
import { FormError } from '../atoms/FormError.tsx'
import { Icon } from '../atoms/Icon.tsx'
import { Label } from '../atoms/Label.tsx'
import { PostThumbnail } from '../atoms/PostThumbnail.tsx'
import { TextArea } from '../atoms/TextArea.tsx'
import { FormField } from '../molecules/FormField.tsx'
import { TagInput } from '../molecules/TagInput.tsx'

type PostFormProps = {
  onCreated: (post: PostDetail) => void
  onDiscard: () => void
}

type UploadedImage = { key: string; url: string; fileName: string }

/** Formulário "Novo projeto": a imagem é enviada para o S3 assim que escolhida; o post só ao publicar. */
export function PostForm({ onCreated, onDiscard }: PostFormProps) {
  const fileInput = useRef<HTMLInputElement>(null)
  const [title, setTitle] = useState('')
  const [description, setDescription] = useState('')
  const [code, setCode] = useState('')
  const [tags, setTags] = useState<string[]>([])
  const [image, setImage] = useState<UploadedImage>()
  const [uploading, setUploading] = useState(false)
  const [submitting, setSubmitting] = useState(false)
  const [error, setError] = useState<string>()

  async function handleFile(event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0]
    event.target.value = '' // permite escolher o mesmo arquivo de novo depois de remover
    if (!file) return
    setUploading(true)
    setError(undefined)
    try {
      const { key, url } = await uploadImage(file)
      setImage({ key, url, fileName: file.name })
    } catch (err) {
      setError(getPostErrorMessage(err, 'upload'))
    } finally {
      setUploading(false)
    }
  }

  async function handleSubmit(event: FormEvent) {
    event.preventDefault()
    setSubmitting(true)
    setError(undefined)
    try {
      const post = await createPost({
        title,
        description,
        code: code.trim() ? code : undefined,
        tags,
        thumbnailKey: image?.key,
      })
      onCreated(post)
    } catch (err) {
      setError(getPostErrorMessage(err, 'create'))
      setSubmitting(false)
    }
  }

  return (
    <form onSubmit={(event) => void handleSubmit(event)} className="flex flex-col gap-6 md:flex-row">
      <div className="flex flex-col gap-4 md:w-[calc(50%-0.75rem)]">
        <PostThumbnail src={image?.url ?? null} alt="Pré-visualização da imagem do projeto" size="detail" rounded="all" />
        <input
          ref={fileInput}
          type="file"
          accept="image/png,image/jpeg,image/webp"
          aria-label="Selecionar imagem do projeto"
          className="sr-only"
          tabIndex={-1}
          onChange={(event) => void handleFile(event)}
        />
        <Button
          type="button"
          variant="neutral"
          icon={<Icon name="upload" />}
          disabled={uploading}
          onClick={() => fileInput.current?.click()}
        >
          {uploading ? 'Enviando...' : 'Carregar imagem'}
        </Button>
        {image && (
          <p className="flex items-center gap-2 text-sm text-mid-gray">
            <span>{image.fileName}</span>
            <button type="button" aria-label="Remover imagem" onClick={() => setImage(undefined)} className="cursor-pointer hover:text-text">
              <Icon name="close" className="size-4" />
            </button>
          </p>
        )}
      </div>

      <div className="flex flex-1 flex-col gap-10">
        <h1 className="text-2xl font-semibold text-text">Novo projeto</h1>
        <div className="flex flex-col gap-6">
          <FormField id="post-title" label="Nome do projeto" value={title} onChange={(e) => setTitle(e.target.value)} required maxLength={120} />
          <div className="flex flex-col gap-2">
            <Label htmlFor="post-description">Descrição</Label>
            <TextArea
              id="post-description"
              rows={5}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              required
              maxLength={2000}
            />
          </div>
          <div className="flex flex-col gap-2">
            <Label htmlFor="post-code">Código</Label>
            <TextArea
              id="post-code"
              rows={6}
              className="font-mono"
              value={code}
              onChange={(e) => setCode(e.target.value)}
              maxLength={20000}
            />
          </div>
          <TagInput id="post-tags" label="Tags" value={tags} onChange={setTags} />
        </div>
        {error && <FormError>{error}</FormError>}
        <div className="flex items-center gap-6">
          <Button type="button" variant="outline" icon={<Icon name="delete" />} onClick={onDiscard}>
            Descartar
          </Button>
          <Button type="submit" icon={<Icon name="publish" />} disabled={submitting || uploading}>
            Publicar
          </Button>
        </div>
      </div>
    </form>
  )
}
