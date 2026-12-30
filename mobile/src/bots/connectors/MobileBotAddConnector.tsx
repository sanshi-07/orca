// Add a connector, as a page inside Connectors: the desktop's AddConnectorDialog as one grouped list, with search
// and the category filter in the bar under the thumb, as Tasks has them. Lists what the phone can add: Orca's
// connectors, the apps Add to <bot> lists, then Add by URL. A tap adds; one already on the bot says Added and opens its page.
import { BOT_CONNECTOR_NAMES } from '../../../../src/shared/bots/create/bot-templates'
import { foldSearchText } from '../../../../src/shared/locale-lowercase-index'
import {
  BOT_APP_CATEGORIES,
  BOT_MCP_APPS,
  type BotAppCategory,
  type BotMcpApp
} from '../../../../src/shared/bots/connectors/bot-mcp-apps'
import { useState, type ReactNode } from 'react'
import { View } from 'react-native'
import { Blocks, Plus, ListFilter, Webhook } from 'lucide-react-native'
import { MobileNoMatchState } from '../../components/feedback/MobileStateView'
import { LIST_LEADING_INSET, ListRow } from '../../components/list/ListGroup'
import { BottomSearchBar } from '../../components/nav-bar/BottomSearchBar'
import { SheetHeader } from '../../components/nav-bar/SheetHeader'
import { useSheetPageFooter } from '../../components/nav-bar/sheet-page-scroll'
import { useMobileTranslation } from '../../i18n/use-mobile-translation'
import { useBackClaim } from '../../navigation/use-back-claim'
import { SettingsSection } from '../../settings/settings-screen-frame'
import { radii } from '../../theme/mobile-theme'
import { themedStyleSheet, useThemedStyles } from '../../theme/themed-styles'
import { useMobileColors } from '../../theme/use-mobile-color-scheme'
import { MobileConnectorLogo } from './MobileConnectorSourceIcon'
import { botMcpAppLine } from '../../../../src/shared/bots/connectors/bot-app-lines'
import { CONNECTOR_SOURCES, type ConnectorSource } from '../../../../src/shared/connectors/external-conversation-link'

type Filter = BotAppCategory | 'mine' | null

/** One row; `added` rows open the bot's own page for it, the rest add it. */
export type AddConnectorOption = {
  id: 'github' | 'webhooks'
  added: boolean
  /** Added and can take another org here. */
  addAnother?: () => void
  /** Not added: how the phone adds it; none hides the row. */
  add?: () => void
  manage: () => void
}

const ICON = 20

const CATEGORY: Record<AddConnectorOption['id'], BotAppCategory | null> = {
  github: 'coding',
  webhooks: null
}

/** An app's own logo, its corners rounded so a full-square logo reads as a small app tile. */
export function AppLogoMark({ slug }: { slug: string }) {
  const styles = useThemedStyles(stylesSheet)
  const colors = useMobileColors()
  const source = CONNECTOR_SOURCES.find((entry) => entry === slug) as ConnectorSource | undefined
  return (
    <View style={styles.logo}>
      {source ? (
        <MobileConnectorLogo source={source} size={ICON} />
      ) : (
        <Blocks size={ICON} color={colors.textSecondary} />
      )}
    </View>
  )
}

export function MobileBotAddConnector(props: {
  botName: string
  options: readonly AddConnectorOption[]
  disabled: boolean
  banner: ReactNode
  onBack: () => void
  apps: {
    /** The ids of the listed apps the bot has as tools. */
    added: ReadonlySet<string>
    onPick: (app: BotMcpApp) => void
    onAddByUrl: () => void
  }
}) {
  const colors = useMobileColors()
  const t = useMobileTranslation()
  const [query, setQuery] = useState('')
  const [picked, setFilter] = useState<Filter>(null)
  const [filtering, setFiltering] = useState(false)
  const [barHeight, setBarHeight] = useState(0)
  useBackClaim(() => {
    if (filtering) {
      setFiltering(false)
    } else {
      props.onBack()
    }
    return true
  })
  const copy: Record<AddConnectorOption['id'], { name: string; line: string; icon: ReactNode }> = {
    github: {
      name: BOT_CONNECTOR_NAMES.github,
      line: t('bots.apps.line.github', 'Mentions and events on issues and PRs'),
      icon: <MobileConnectorLogo source="github" size={ICON} />
    },
    webhooks: {
      name: t('bots.webhooks.name', 'Webhooks'),
      line: t('bots.apps.webhooks.line', 'Events from any tool or script'),
      icon: <Webhook size={ICON} color={colors.textSecondary} />
    }
  }
  const categoryLabel: Record<BotAppCategory, string> = {
    coding: t('bots.apps.category.coding', 'Coding'),
    chat: t('bots.apps.category.chat', 'Chat'),
    docs: t('bots.apps.category.docs', 'Docs and projects'),
    mail: t('bots.apps.category.mail', 'Mail and meetings'),
    monitoring: t('bots.apps.category.monitoring', 'Monitoring'),
    sales: t('bots.apps.category.sales', 'Sales and support'),
    design: t('bots.apps.category.design', 'Design')
  }
  const mineLabel = t('bots.apps.onBot', 'On {{bot}}', { bot: props.botName })
  const listed = props.options.filter((option) => option.added || option.add)
  const needle = foldSearchText(query.trim())
  // In Add to <bot>'s order: by category, then as listed.
  const mcpApps = BOT_APP_CATEGORIES.flatMap((category) =>
    BOT_MCP_APPS.filter((app) => app.category === category)
  )
  const mineCount =
    listed.filter((option) => option.added).length +
    mcpApps.filter((app) => props.apps.added.has(app.id)).length
  // On <bot> lapses once nothing is on it.
  const filter = picked === 'mine' && mineCount === 0 ? null : picked
  const shown = listed.filter(
    (option) =>
      (filter === null || (filter === 'mine' ? option.added : CATEGORY[option.id] === filter)) &&
      (needle === '' ||
        foldSearchText(`${copy[option.id].name} ${copy[option.id].line}`).includes(needle))
  )
  const mcpShown = mcpApps.filter(
    (app) =>
      (filter === null ||
        (filter === 'mine' ? props.apps.added.has(app.id) : app.category === filter)) &&
      (needle === '' || foldSearchText(`${app.name} ${botMcpAppLine(app, t)}`).includes(needle))
  )
  const categories = BOT_APP_CATEGORIES.filter(
    (category) =>
      listed.some((option) => CATEGORY[option.id] === category) ||
      mcpApps.some((app) => app.category === category)
  )
  const filterLabel = filter === null ? null : filter === 'mine' ? mineLabel : categoryLabel[filter]
  const addedValue = t('bots.apps.added', 'Added')

  useSheetPageFooter(
    filtering ? null : (
      <BottomSearchBar
        value={query}
        onChangeText={setQuery}
        placeholder={t('bots.apps.search', 'Search apps')}
        bottomInset={0}
        inSheet
        onCoveredHeightChange={setBarHeight}
        leading={{
          icon: ListFilter,
          accessibilityLabel: filterLabel
            ? t('bots.apps.filterActive', 'Filter, {{filter}}', { filter: filterLabel })
            : t('bots.apps.filter', 'Filter'),
          onPress: () => setFiltering(true),
          badge: filter === null ? 0 : 1
        }}
      />
    )
  )

  if (filtering) {
    const choice = (value: Filter, label: string) => (
      <ListRow
        key={value ?? 'all'}
        title={label}
        selected={filter === value}
        onPress={() => setFilter(value)}
      />
    )
    return (
      <>
        <SheetHeader
          title={t('bots.apps.filter', 'Filter')}
          trailing={{ label: t('common.done', 'Done'), onPress: () => setFiltering(false) }}
        />
        <SettingsSection first radioGroup>
          {choice(null, t('bots.apps.all', 'All apps'))}
          {mineCount > 0 ? choice('mine', mineLabel) : null}
          {categories.map((category) => choice(category, categoryLabel[category]))}
        </SettingsSection>
      </>
    )
  }

  const nothing = shown.length === 0 && mcpShown.length === 0
  return (
    <>
      <SheetHeader
        title={t('settings.bots.addConnector', 'Add a connector')}
        subtitle={props.botName}
        onBack={{ label: t('bots.connectors.back', 'Back to Connectors'), onPress: props.onBack }}
      />
      {props.banner}
      {nothing ? (
        <MobileNoMatchState
          message={t('bots.apps.noMatch', 'No app matches “{{query}}”.', { query: query.trim() })}
        />
      ) : (
        <>
          {shown.length > 0 ? (
            <SettingsSection
              title={t('bots.apps.connectors', 'Connectors')}
              first
              separatorInset={LIST_LEADING_INSET}
            >
              {shown.map((option) => {
                const { name, line, icon } = copy[option.id]
                return (
                  <ListRow
                    emphasis="content"
                    key={option.id}
                    leading={icon}
                    title={name}
                    subtitle={line}
                    subtitleLines={1}
                    value={option.added ? addedValue : undefined}
                    navigates
                    disabled={props.disabled && !(option.added && !option.addAnother)}
                    onPress={option.added ? (option.addAnother ?? option.manage) : option.add}
                  />
                )
              })}
            </SettingsSection>
          ) : null}
          {mcpShown.length > 0 ? (
            <SettingsSection
              title={t('bots.apps.appsCaption', 'Apps')}
              first={shown.length === 0}
              separatorInset={LIST_LEADING_INSET}
            >
              {mcpShown.map((app) => {
                const onBot = props.apps.added.has(app.id)
                return (
                  <ListRow
                    emphasis="content"
                    key={app.id}
                    leading={<AppLogoMark slug={app.id} />}
                    title={app.name}
                    subtitle={botMcpAppLine(app, t)}
                    subtitleLines={1}
                    value={onBot ? addedValue : undefined}
                    navigates
                    disabled={props.disabled && !onBot}
                    onPress={() => props.apps.onPick(app)}
                  />
                )
              })}
            </SettingsSection>
          ) : null}
        </>
      )}
      <SettingsSection separatorInset={LIST_LEADING_INSET}>
        <ListRow
          leading={<Plus size={18} color={colors.textMuted} />}
          title={t('bots.apps.addByUrl', 'Add by URL')}
          disabled={props.disabled}
          navigates
          onPress={props.apps.onAddByUrl}
        />
      </SettingsSection>
      <View style={{ height: barHeight }} />
    </>
  )
}

const stylesSheet = themedStyleSheet(() => ({
  logo: { borderRadius: radii.mark, overflow: 'hidden' }
}))
