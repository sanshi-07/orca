// One trip's side on the host, for the phone's GitHub connect trip (use-phone-connect-trip): through
// Orca Cloud (bots.connect.*).
import type { RpcClient } from '../../transport/rpc/rpc-client-contract'
import {
  connectorHostCall,
  connectCancel,
  connectStart,
  connectWait,
  type PhoneConnectLink
} from './connector-host-operations'

/** The trip's page in Orca's browser on the host. */
export type ConnectSignInPage = { url: string; browserPageId: string | null }

export type PhoneConnectTrip =
  | { status: 'idle' }
  /** `here`: the page this phone's own browser opened, as nothing could show it in Orca's browser. */
  | { status: 'waiting'; since: number; page: ConnectSignInPage | null; here?: string }
  | { status: 'linked'; link: PhoneConnectLink }
  /** `errorCode`: the host's HOST_COPY code for `error`, when it sent one. */
  | { status: 'failed'; error: string; errorCode?: string }

/** The host couldn't wait for the return, so the sign-in finishes in Orca there. */
export const CONNECT_ON_HOST = 'loopback_unavailable'
export const CANCELLED = 'cancelled'
export const EXPIRED = 'expired'
// The cloud's connect session lives this long; a dropped wait is asked again this often.
export const TRIP_MS = 10 * 60_000
export const RETRY_MS = 2_000
const WAIT_TIMEOUT_MS = 60_000
export const IDLE: PhoneConnectTrip = { status: 'idle' }

export const pause = () => new Promise((resolve) => setTimeout(resolve, RETRY_MS))

/** Cancels a trip's side on the host. `own`: a flow only this phone started, which ends with the screen. */
export type HostTripCancel = { cancel: () => void; own: boolean }

/** A trip's side on the host: its page and one wait (null while it still waits). */
export type HostTrip = HostTripCancel & {
  url: string
  wait: () => Promise<PhoneConnectTrip | null>
}
export type HostTripStart =
  | { ok: true; trip: HostTrip }
  | { ok: false; error: string; errorCode?: string }

export async function beginConnect(
  client: RpcClient,
  source: 'github',
  switchAccount: boolean
): Promise<HostTripStart> {
  const started = await connectorHostCall(
    () => connectStart.request(client, { source, switchAccount }, { failWhenDisconnected: true }),
    connectStart.interpret
  )
  if (!started.ok) {
    return started
  }
  const { tripId, authorizeUrl } = started.value
  return {
    ok: true,
    trip: {
      url: authorizeUrl,
      own: false,
      cancel: () => void connectCancel.request(client, { source }).catch(() => {}),
      wait: async () => {
        const waited = await connectWait
          .request(client, { tripId }, { timeoutMs: WAIT_TIMEOUT_MS })
          .then((reply) => connectWait.interpret(reply))
          .catch(() => null)
        if (waited?.state !== 'done') {
          return null
        }
        const { result } = waited
        return result.ok
          ? // Null: the host had no loopback and the trip ends at "Open Orca", which only it redeems.
            result.value
            ? { status: 'linked', link: result.value }
            : { status: 'failed', error: CONNECT_ON_HOST }
          : result.error === CANCELLED
            ? IDLE
            : { status: 'failed', error: result.error }
      }
    }
  }
}

