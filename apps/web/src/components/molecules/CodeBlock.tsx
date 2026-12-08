/** Bloco "Código:" da página do post. Não renderiza quando o post não tem código. */
export function CodeBlock({ code }: { code: string | null }) {
  if (!code) return null
  return (
    <section aria-labelledby="codigo-titulo" className="flex flex-col gap-2">
      <h2 id="codigo-titulo" className="text-2xl font-semibold text-mid-gray">
        Código:
      </h2>
      {/* Rolável na horizontal: precisa ser focável para quem navega por teclado. */}
      <pre tabIndex={0} role="region" aria-labelledby="codigo-titulo" className="overflow-x-auto rounded-lg bg-surface p-4 font-mono text-sm text-light-gray shadow-editor">
        <code>{code}</code>
      </pre>
    </section>
  )
}
