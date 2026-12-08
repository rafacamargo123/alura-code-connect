import AxeBuilder from '@axe-core/playwright'
import { expect, test } from '@playwright/test'
import { firstPostPath, mockApi, profilePath } from './support/mockApi.ts'

// WCAG 2.x níveis A e AA (inclui 2.1 e 2.2 AA).
const WCAG_AA_TAGS = ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa']

const pages = [
  { name: 'Login', path: '/login' },
  { name: 'Cadastro', path: '/cadastro' },
  // Feed e detalhes são públicos; a API é simulada no navegador (ver support/mockApi.ts).
  { name: 'Feed', path: '/' },
  { name: 'Detalhes do post', path: firstPostPath },
  { name: 'Perfil', path: profilePath },
  { name: 'Sobre nós', path: '/sobre-nos' },
]

const viewports = [
  { name: 'desktop', width: 1280, height: 800 },
  // 320px: critério 1.4.10 (Reflow)
  { name: 'mobile', width: 320, height: 640 },
]

for (const { name, path } of pages) {
  for (const viewport of viewports) {
    test(`${name} (${viewport.name}) não tem violações WCAG AA`, async ({ page }) => {
      await mockApi(page)
      await page.setViewportSize({ width: viewport.width, height: viewport.height })
      await page.goto(path)
      await page.waitForLoadState('networkidle')

      const results = await new AxeBuilder({ page }).withTags(WCAG_AA_TAGS).analyze()

      // Anexa o relatório completo para facilitar o levantamento dos problemas.
      await test.info().attach('axe-results.json', {
        body: JSON.stringify(results.violations, null, 2),
        contentType: 'application/json',
      })

      const summary = results.violations.map((v) => ({
        rule: v.id,
        impact: v.impact,
        help: v.help,
        wcag: v.tags.filter((t) => /^wcag\d+$/.test(t)),
        nodes: v.nodes.map((n) => n.target.join(' ')),
      }))
      expect(summary, JSON.stringify(summary, null, 2)).toEqual([])
    })
  }
}
