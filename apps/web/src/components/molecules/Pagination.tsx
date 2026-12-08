type PaginationProps = {
  page: number
  totalPages: number
  onChange: (page: number) => void
}

const buttonClasses =
  'cursor-pointer rounded px-4 py-2 text-lg text-text hover:text-primary disabled:cursor-not-allowed disabled:text-mid-gray disabled:opacity-60 disabled:hover:text-mid-gray'

/** Anterior / Próxima. Não renderiza com uma página só. */
export function Pagination({ page, totalPages, onChange }: PaginationProps) {
  if (totalPages <= 1) return null
  return (
    <nav aria-label="Paginação" className="flex items-center justify-center gap-4">
      <button type="button" className={buttonClasses} disabled={page <= 1} onClick={() => onChange(page - 1)}>
        Anterior
      </button>
      <span aria-current="page" className="text-lg text-muted">
        Página {page} de {totalPages}
      </span>
      <button type="button" className={buttonClasses} disabled={page >= totalPages} onClick={() => onChange(page + 1)}>
        Próxima
      </button>
    </nav>
  )
}
