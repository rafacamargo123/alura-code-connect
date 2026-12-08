import { render } from '@testing-library/react'
import type { ReactElement } from 'react'
import { MemoryRouter } from 'react-router'
import { AuthContext, type AuthContextValue } from '../auth/AuthContext.ts'

export function makeAuth(overrides: Partial<AuthContextValue> = {}): AuthContextValue {
  return {
    user: null,
    status: 'anonymous',
    login: vi.fn().mockResolvedValue(undefined),
    register: vi.fn().mockResolvedValue(undefined),
    logout: vi.fn(),
    updateUser: vi.fn(),
    ...overrides,
  }
}

/** Renderiza dentro de um MemoryRouter e de um AuthContext controlado pelo teste. */
export function renderWithProviders(
  ui: ReactElement,
  { route = '/', auth = makeAuth() }: { route?: string; auth?: AuthContextValue } = {},
) {
  return {
    auth,
    ...render(
      <MemoryRouter initialEntries={[route]}>
        <AuthContext value={auth}>{ui}</AuthContext>
      </MemoryRouter>,
    ),
  }
}
