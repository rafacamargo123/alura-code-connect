/** Rota para a qual voltar depois do login (`state.from`), aceitando só caminhos internos. */
export function getRedirectTarget(state: unknown): string {
  const from = (state as { from?: unknown } | null)?.from
  return typeof from === 'string' && from.startsWith('/') && !from.startsWith('//') ? from : '/'
}
