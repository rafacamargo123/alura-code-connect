import { Tag } from '../atoms/Tag.tsx'
import type { Tag as TagData } from '../../services/postsService.ts'

type TagFilterBarProps = {
  /** Filtros ativos, com o nome para exibir. */
  active: TagData[]
  /** Tags sugeridas (as mais usadas) que ainda não estão ativas. */
  suggestions: TagData[]
  onToggle: (slug: string) => void
  onClear: () => void
  /** Há busca de texto ou tags ativas: habilita "Limpar tudo". */
  canClear: boolean
}

/** Filtros por tag: chips ativos (clique remove), sugestões (clique adiciona) e "Limpar tudo". */
export function TagFilterBar({ active, suggestions, onToggle, onClear, canClear }: TagFilterBarProps) {
  const activeSlugs = new Set(active.map((tag) => tag.slug))
  return (
    <div className="flex items-center justify-between gap-4">
      <ul aria-label="Filtros por tag" className="flex flex-wrap items-center gap-x-6 gap-y-2">
        {active.map((tag) => (
          <li key={tag.slug}>
            <Tag variant="active" icon="close" onClick={() => onToggle(tag.slug)} aria-label={`Remover filtro ${tag.name}`}>
              {tag.name}
            </Tag>
          </li>
        ))}
        {suggestions
          .filter((tag) => !activeSlugs.has(tag.slug))
          .map((tag) => (
            <li key={tag.slug}>
              <Tag onClick={() => onToggle(tag.slug)} aria-label={`Filtrar por ${tag.name}`}>
                {tag.name}
              </Tag>
            </li>
          ))}
      </ul>
      {canClear && (
        <button type="button" onClick={onClear} className="shrink-0 cursor-pointer text-lg text-mid-gray hover:text-text">
          Limpar tudo
        </button>
      )}
    </div>
  )
}
