// The pages Connectors opens in place of its list; `from` is where a setup's Close returns.
export type ConnectorPage =
  | { kind: 'list' }
  | { kind: 'add' }
  /** Who can ask for one connector the phone can't set up; `key` is its row's. */
  | { kind: 'people'; key: string }
  /** No installation: GitHub as a whole, until it is linked and installed. */
  | { kind: 'github'; installationId: string | null }
  /** `signIn`: opens on GitHub's sign-in, as Add another GitHub account, Refresh and Reconnect do. */
  | { kind: 'github-setup'; from: ConnectorPage; signIn?: true }
  /** An app the bot has as a tool; `signIn` opens on its sign-in, `editing` on its Edit page. */
  | { kind: 'tool'; name: string; signIn: boolean; editing?: boolean }
  /** Add by URL; `preset`: a listed app's address and name, to add as they are or change first. */
  | { kind: 'add-tool'; preset?: { source: string; name: string }; from: ConnectorPage }

export type AccountConnectorPage = Extract<
  ConnectorPage,
  {
    kind: 'github' | 'github-setup'
  }
>

/** How deep a page sits under Connectors' list: one below the page it opened from. */
export function connectorPageDepth(page: ConnectorPage): number {
  if (page.kind === 'list') {
    return 0
  }
  const depth = 'from' in page ? connectorPageDepth(page.from) + 1 : 1
  return page.kind === 'tool' && page.editing ? depth + 1 : depth
}

/** A page's level: its kind and whose it is, so a sign-in finishing on the same page stays put. */
export function connectorPageLevel(page: ConnectorPage): string {
  const whose =
    'installationId' in page
      ? page.installationId
      : 'key' in page
        ? page.key
        : 'name' in page
          ? `${page.name}${page.editing ? ':edit' : ''}`
          : ''
  return `${connectorPageDepth(page)}:${page.kind}:${whose ?? ''}`
}
