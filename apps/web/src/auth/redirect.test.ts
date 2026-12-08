import { getRedirectTarget } from './redirect.ts'

describe('getRedirectTarget', () => {
  it('returns the internal path stored in the location state', () => {
    expect(getRedirectTarget({ from: '/posts/1?x=1' })).toBe('/posts/1?x=1')
  })

  it.each([null, undefined, {}, { from: 42 }, { from: 'https://evil.test' }, { from: '//evil.test' }])(
    'falls back to the feed for %j',
    (state) => {
      expect(getRedirectTarget(state)).toBe('/')
    },
  )
})
