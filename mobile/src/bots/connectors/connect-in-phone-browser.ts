// A sign-in nothing could show in Orca's browser (a host with no browser of its own, and no paired computer
// showing it here) opens in this phone's browser instead, on a host that takes it back from here: GitHub's
// through "Open Orca"'s link, which this phone hands to that host to redeem.
import { CONNECTOR_SIGN_IN_ON_PHONE_RUNTIME_CAPABILITY } from '../../../../src/shared/bot-runtime-capabilities'
import { CONNECTOR_CONNECT_CODE_PATTERN } from '../../../../src/shared/connectors/connector-return-link-url'
import { readConnectionStatusProbe } from '../../transport/connection/runtime-status-probe'
import type { RpcClient } from '../../transport/rpc/rpc-client-contract'
import { connectCancel, connectRedeem, connectStart, connectorHostCall } from './connector-host-operations'
import { CANCELLED, EXPIRED, TRIP_MS, type HostTripStart } from './connect-host-trip'
import { openConnectorLink } from './connector-link'
import {
  awaitConnectorReturn,
  beginConnectorReturnRedeem,
  connectorReturnReachesTrip
} from './connector-return-link'
import type { ConnectAsk } from './use-phone-connect-trip'

/** The trip again with its page in this phone's browser: "Open Orca" brings its link back to this
 *  phone, which hands it to the host to redeem as its own account, as the desktop does. */
async function beginConnectHere(
  client: RpcClient,
  source: 'github',
  switchAccount: boolean,
  current: () => boolean
): Promise<HostTripStart> {
  const started = await connectorHostCall(
    () =>
      connectStart.request(
        client,
        { source, switchAccount, returnTo: 'client' },
        { failWhenDisconnected: true }
      ),
    connectStart.interpret
  )
  if (!started.ok) {
    return started
  }
  if (!current()) {
    return { ok: false, error: CANCELLED }
  }
  let stopped = false
  const queued: string[] = []
  let wake: (() => void) | null = null
  const pulse = () => {
    const next = wake
    wake = null
    next?.()
  }
  const leave = awaitConnectorReturn(source, (token) => {
    // Reject malformed/stray tokens before they can touch the host or disturb this live trip.
    if (stopped || !CONNECTOR_CONNECT_CODE_PATTERN.test(token)) {
      return
    }
    if (!queued.includes(token) && queued.length < 8) {
      queued.push(token)
      pulse()
    }
  })
  const finish = () => {
    if (stopped) {
      return
    }
    stopped = true
    clearTimeout(timer)
    leave()
    pulse()
  }
  const timer = setTimeout(finish, TRIP_MS)
  const nextToken = (): Promise<string | null> => {
    if (queued.length > 0) {
      return Promise.resolve(queued.shift()!)
    }
    if (stopped) {
      return Promise.resolve(null)
    }
    return new Promise<string | null>((resolve) => {
      wake = () => resolve(queued.length > 0 ? queued.shift()! : null)
    })
  }
  return {
    ok: true,
    trip: {
      url: started.value.authorizeUrl,
      // Opened in this phone's browser alone, so leaving or replacing the trip releases its listener and host fallback.
      own: true,
      cancel: () => {
        finish()
        void connectCancel.request(client, { source }).catch(() => {})
      },
      wait: async () => {
        // Keep the waiter (and shell claim + resume-swap protection) alive through redemption so a
        // stray/stale link or mid-redeem app resume cannot abort or reload a live sign-in.
        while (!stopped && current()) {
          const token = await nextToken()
          if (token === null) {
            finish()
            return { status: 'failed', error: EXPIRED }
          }
          const endRedeem = beginConnectorReturnRedeem()
          let redeemed
          try {
            redeemed = await connectorHostCall(
              () => connectRedeem.request(client, { source, result: token }),
              connectRedeem.interpret
            )
          } finally {
            endRedeem()
          }
          if (redeemed.ok) {
            finish()
            return { status: 'linked', link: redeemed.value }
          }
          if (
            !stopped &&
            current() &&
            (redeemed.error === 'expired' || redeemed.error === 'wrong_account')
          ) {
            // The host keeps its fallback alive after a refused foreign/stale code; stay waiting.
            continue
          }
          finish()
          return { status: 'failed', error: redeemed.error }
        }
        finish()
        return { status: 'failed', error: EXPIRED }
      }
    }
  }
}

/** The host supports phone sign-in, but this Orca Mobile shell predates connector return-link forwarding. */
export const CONNECT_UPDATE_MOBILE = 'update_mobile'

/** The sign-in moved to this phone's browser, on a host that takes it back from here; null keeps not-routed. */
export async function signInHere(
  client: RpcClient,
  ask: ConnectAsk,
  current: () => boolean
): Promise<HostTripStart | null> {
  const capabilities = readConnectionStatusProbe(client)?.capabilities
  if (!capabilities?.includes(CONNECTOR_SIGN_IN_ON_PHONE_RUNTIME_CAPABILITY)) {
    return null
  }
  if (!connectorReturnReachesTrip()) {
    return { ok: false, error: CONNECT_UPDATE_MOBILE }
  }
  // A new trip without the host's loopback, which replaces the one started for Orca's browser.
  const started = await beginConnectHere(client, ask.source, ask.switchAccount, current)
  if (!started.ok) {
    return started
  }
  if (!openConnectorLink(started.trip.url)) {
    started.trip.cancel()
    return null
  }
  return started
}
