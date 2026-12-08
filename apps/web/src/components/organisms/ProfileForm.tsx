import { useRef, useState, type ChangeEvent, type FormEvent } from 'react'
import type { User } from '../../services/authService.ts'
import { getProfileErrorMessage } from '../../services/profileErrors.ts'
import { removeAvatar, updateMyProfile, uploadAvatar } from '../../services/usersService.ts'
import { Avatar } from '../atoms/Avatar.tsx'
import { Button } from '../atoms/Button.tsx'
import { FormError } from '../atoms/FormError.tsx'
import { Label } from '../atoms/Label.tsx'
import { TextArea } from '../atoms/TextArea.tsx'

const BIO_MAX_LENGTH = 500

type ProfileFormProps = {
  user: User
  /** Chamado a cada mudança já salva (foto ou bio), para atualizar o usuário logado. */
  onUpdated: (user: User) => void
  /** Chamado ao salvar a bio ou cancelar: o pai decide para onde voltar. */
  onClose: () => void
}

/** Edição do perfil: a foto é enviada assim que escolhida; a bio só ao salvar. */
export function ProfileForm({ user, onUpdated, onClose }: ProfileFormProps) {
  const fileInput = useRef<HTMLInputElement>(null)
  const [bio, setBio] = useState(user.bio ?? '')
  const [uploading, setUploading] = useState(false)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState<string>()

  async function handleFile(event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0]
    event.target.value = '' // permite escolher o mesmo arquivo de novo
    if (!file) return
    setUploading(true)
    setError(undefined)
    try {
      onUpdated(await uploadAvatar(file))
    } catch (err) {
      setError(getProfileErrorMessage(err, 'avatar'))
    } finally {
      setUploading(false)
    }
  }

  async function handleRemove() {
    setUploading(true)
    setError(undefined)
    try {
      await removeAvatar()
      onUpdated({ ...user, avatarUrl: null })
    } catch (err) {
      setError(getProfileErrorMessage(err, 'avatar'))
    } finally {
      setUploading(false)
    }
  }

  async function handleSubmit(event: FormEvent) {
    event.preventDefault()
    setSaving(true)
    setError(undefined)
    try {
      onUpdated(await updateMyProfile({ bio: bio.trim() || null }))
      onClose()
    } catch (err) {
      setError(getProfileErrorMessage(err, 'save'))
      setSaving(false)
    }
  }

  return (
    <form onSubmit={(event) => void handleSubmit(event)} className="flex flex-col gap-6 md:flex-row">
      <div className="flex flex-col items-center gap-4 md:w-64">
        <Avatar name={user.name} src={user.avatarUrl} size="xl" />
        <input
          ref={fileInput}
          type="file"
          accept="image/png,image/jpeg,image/webp"
          aria-label="Selecionar foto do perfil"
          className="sr-only"
          tabIndex={-1}
          onChange={(event) => void handleFile(event)}
        />
        <Button type="button" variant="neutral" disabled={uploading} onClick={() => fileInput.current?.click()}>
          {uploading ? 'Enviando...' : 'Alterar foto'}
        </Button>
        {user.avatarUrl && (
          <Button type="button" variant="neutral" disabled={uploading} onClick={() => void handleRemove()}>
            Remover foto
          </Button>
        )}
      </div>

      <div className="flex flex-1 flex-col gap-10">
        <h1 className="text-2xl font-semibold text-text">Editar perfil</h1>
        <div className="flex flex-col gap-2">
          <Label htmlFor="profile-bio">Bio</Label>
          <TextArea id="profile-bio" rows={6} value={bio} onChange={(e) => setBio(e.target.value)} maxLength={BIO_MAX_LENGTH} />
          <p className="text-sm text-muted">
            {bio.length} de {BIO_MAX_LENGTH} caracteres
          </p>
        </div>
        {error && <FormError>{error}</FormError>}
        <div className="flex items-center gap-6">
          <Button type="button" variant="outline" onClick={onClose}>
            Cancelar
          </Button>
          <Button type="submit" disabled={saving || uploading}>
            Salvar
          </Button>
        </div>
      </div>
    </form>
  )
}
