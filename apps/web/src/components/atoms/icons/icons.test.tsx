import { render } from '@testing-library/react'
import { ArrowRightIcon } from './ArrowRightIcon.tsx'
import { ClipboardIcon } from './ClipboardIcon.tsx'
import { LoginIcon } from './LoginIcon.tsx'

describe('icons', () => {
  it('render decorative svgs and forward props', () => {
    const { container } = render(
      <>
        <ArrowRightIcon className="a" />
        <ClipboardIcon className="b" />
        <LoginIcon className="c" />
      </>,
    )
    const svgs = container.querySelectorAll('svg')
    expect(svgs).toHaveLength(3)
    svgs.forEach((svg) => expect(svg).toHaveAttribute('aria-hidden', 'true'))
    expect(svgs[0]).toHaveClass('a')
    expect(svgs[1]).toHaveClass('b')
    expect(svgs[2]).toHaveClass('c')
  })
})
