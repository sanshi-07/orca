// Host-side connector calls on the phone's bot allowlist: GitHub linking and state, cloud connect trips,
// and the people reads for Discord and Feishu/Lark.
import * as z from 'zod'
import {
  ConnectorGitHubState,
  ConnectorGitHubUsersResponse
} from '../../../../src/shared/connector-bot-github-contract'
import {
  ConnectorDiscordPeopleResponse,
  ConnectorDiscordState
} from '../../../../src/shared/connector-bot-discord-contract'
import { isHostNotConnectedError } from '../../query/host-query-errors'
import type { RpcResponse } from '../../transport/rpc/rpc-wire-types'
import { bindDeferredRpcOperation, defineRpcOperation } from '../../transport/rpc/rpc-operation'
import { rpcResultVariant } from '../../transport/rpc/rpc-operation-result-reader'

/** The phone's own code for a host it can't reach. */
export const HOST_OFFLINE = 'host_offline'

/** One host call: the host's answer, or its error code; a host that can't be reached says so. */
export async function connectorHostCall<
  Answer extends { ok: true } | { ok: false; error: string }
>(
  send: () => Promise<RpcResponse>,
  interpret: (reply: RpcResponse) => Answer
): Promise<Answer | { ok: false; error: string }> {
  try {
    return interpret(await send())
  } catch (error) {
    return { ok: false, error: isHostNotConnectedError(error) ? HOST_OFFLINE : 'failed' }
  }
}

const refusal = z.looseObject({ ok: z.literal(false), error: z.string() })
const result = <Value extends z.ZodType>(value: Value) =>
  z.union([z.looseObject({ ok: z.literal(true), value }), refusal])

function operation<
  Method extends
    | 'bots.connect.start'
    | 'bots.connect.wait'
    | 'bots.connect.cancel'
    | 'bots.connect.redeem'
    | 'bots.github.setDefaultBot'
    | 'bots.github.unlink'
    | 'bots.github.state'
    | 'bots.github.users'
    | 'bots.discord.state'
    | 'bots.discord.people'
    | 'bots.lark.people',
  Value extends z.ZodType
>(method: Method, read: Value) {
  return bindDeferredRpcOperation(
    defineRpcOperation({
      name: method,
      method,
      acceptance: 'require-result-or-throw-message',
      barrier: 'after-caller-barrier',
      read: rpcResultVariant(method, read)
    })
  )
}

/** What a finished trip linked; null when it ended at "Open Orca", whose link then redeems. */
const ConnectLink = z
  .looseObject({
    workspace: z.looseObject({ id: z.string() }).optional(),
    install: z.string().optional()
  })
  .nullable()
export type PhoneConnectLink = z.infer<typeof ConnectLink>

type ConnectorReadMethod =
  | 'bots.github.state'
  | 'bots.github.users'
  | 'bots.discord.state'
  | 'bots.discord.people'
  | 'bots.lark.people'

function connectorRead<Method extends ConnectorReadMethod, Value extends z.ZodType>(
  method: Method,
  value: Value
) {
  return bindDeferredRpcOperation(
    defineRpcOperation({
      name: method,
      method,
      acceptance: 'require-result-or-throw-message',
      barrier: 'after-caller-barrier',
      read: rpcResultVariant(
        method,
        z.union([
          z.looseObject({ ok: z.literal(true), value }),
          z.looseObject({ ok: z.literal(false), error: z.string() })
        ])
      )
    })
  )
}

export const connectStart = operation(
  'bots.connect.start',
  result(z.looseObject({ tripId: z.string(), authorizeUrl: z.string() }))
)

export const connectWait = operation(
  'bots.connect.wait',
  z.union([
    z.looseObject({ state: z.literal('waiting') }),
    z.looseObject({ state: z.literal('done'), result: result(ConnectLink) })
  ])
)

export const connectCancel = operation('bots.connect.cancel', z.unknown())

/** Hands "Open Orca"'s result to the host whose trip it ended, which redeems it as its own account. */
export const connectRedeem = operation('bots.connect.redeem', result(ConnectLink))

export const gitHubSetDefaultBot = operation(
  'bots.github.setDefaultBot',
  result(z.unknown().optional())
)
export const gitHubUnlink = operation('bots.github.unlink', result(z.unknown().optional()))

// A teammate's view of a shared agent has no install address.
const TEAMMATE_INSTALL_URL = { installUrl: z.string() }

export const gitHubStateRead = connectorRead(
  'bots.github.state',
  ConnectorGitHubState.extend(TEAMMATE_INSTALL_URL)
)
export const gitHubUsersRead = connectorRead('bots.github.users', ConnectorGitHubUsersResponse)

export const discordStateRead = connectorRead('bots.discord.state', ConnectorDiscordState)
export const discordPeopleRead = connectorRead(
  'bots.discord.people',
  ConnectorDiscordPeopleResponse
)
export const larkPeopleRead = connectorRead(
  'bots.lark.people',
  z.looseObject({
    people: z.array(
      z.looseObject({
        openId: z.string(),
        name: z.string(),
        app: z.literal(true).optional().catch(undefined)
      })
    ),
    groups: z
      .array(
        z.looseObject({
          chatId: z.string(),
          name: z.string(),
          nameShared: z.literal(true).optional().catch(undefined)
        })
      )
      .optional(),
    complete: z.boolean().optional(),
    findsColleagues: z.boolean().optional().catch(undefined),
    searchFailed: z.literal(true).optional().catch(undefined)
  })
)
