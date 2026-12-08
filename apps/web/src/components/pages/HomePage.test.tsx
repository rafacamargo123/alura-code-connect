import { screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { Route, Routes } from 'react-router'
import { makeAuth, renderWithProviders } from '../../test/renderWithProviders.tsx'
import { HomePage } from './HomePage.tsx'

const user = { id: '1', name: 'Ana', email: 'ana@example.com', createdAt: '2026-01-01T00:00:00Z' }

describe('HomePage', () => {
  it('greets the user and logs out', async () => {
    const auth = makeAuth({ status: 'authenticated', user })
    renderWithProviders(
      <Routes>
        <Route path="/" element={<HomePage />} />
        <Route path="/login" element={<p>login route</p>} />
      </Routes>,
      { auth },
    )
    expect(screen.getByRole('heading', { name: 'Olá, Ana' })).toBeInTheDocument()
    expect(screen.getByText('ana@example.com')).toBeInTheDocument()
    await userEvent.click(screen.getByRole('button', { name: 'Sair' }))
    expect(auth.logout).toHaveBeenCalled()
    expect(screen.getByText('login route')).toBeInTheDocument()
  })
})
