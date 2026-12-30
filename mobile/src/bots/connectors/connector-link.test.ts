import { describe, expect, it, vi } from 'vitest'

vi.mock('../../platform/external-links/external-link', () => ({ openExternalLink: vi.fn() }))
import { connectorLinkTarget, GITHUB_LINK_HOSTS } from './connector-link'

describe('connectorLinkTarget', () => {
  it('refuses non-https schemes and malformed URLs', () => {
    expect(connectorLinkTarget('http://github.com/apps/orca')).toBeNull()
    expect(connectorLinkTarget('javascript:alert(1)')).toBeNull()
    expect(connectorLinkTarget('intent://x#Intent;end')).toBeNull()
    expect(connectorLinkTarget('not a url')).toBeNull()
    expect(connectorLinkTarget('')).toBeNull()
  })

  it('refuses hosts outside the provider, including lookalikes and credentials', () => {
    expect(connectorLinkTarget('https://evil.example/', GITHUB_LINK_HOSTS)).toBeNull()
    expect(connectorLinkTarget('https://github.com.evil.example/', GITHUB_LINK_HOSTS)).toBeNull()
    expect(connectorLinkTarget('https://notgithub.com/', GITHUB_LINK_HOSTS)).toBeNull()
    expect(connectorLinkTarget('https://github.com@evil.example/', GITHUB_LINK_HOSTS)).toBeNull()
    expect(connectorLinkTarget('https://user:pw@github.com/', GITHUB_LINK_HOSTS)).toBeNull()
  })

  it('accepts https on the provider host and its subdomains', () => {
    expect(
      connectorLinkTarget('https://github.com/apps/orca/installations/new', GITHUB_LINK_HOSTS)
    ).toBe('https://github.com/apps/orca/installations/new')
  })
})
