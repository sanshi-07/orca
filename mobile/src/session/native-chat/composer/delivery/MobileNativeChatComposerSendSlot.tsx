import { View } from 'react-native'
import { mobileNativeChatComposerStylesSheet as stylesSheet } from '../field/mobile-native-chat-composer-styles'
import type { NativeChatSendFollowUp } from '../../../../../../src/shared/native-chat/input/composer/native-chat-follow-up-behavior'
import { MobileNativeChatStopButton } from '../../input/MobileNativeChatStopButton'
import { MobileNativeChatControlSwap } from '../../input/mobile-native-chat-control-swap'
import type { MobileNativeChatSendIntent } from './mobile-native-chat-send'
import { mobileNativeChatComposerShowsStop } from '../field/mobile-native-chat-composer-layout'
import {
  MobileNativeChatSendButton,
  MobileNativeChatSteerPreviewButton
} from './MobileNativeChatSendButton'
import type { MobileNativeChatSteerHead } from '../menus/use-mobile-native-chat-composer-tray'
import type { MobileNativeChatSteerChordPreview } from '../field/use-mobile-native-chat-steer-chord-preview'
import { useThemedStyles } from '../../../../theme/themed-styles'
import { useMobileStopAfterSendGuard } from './use-mobile-stop-after-send-guard'

/** Send's slot outside a queued edit, beside Stop where Send can't deliver, or a held Cmd/Ctrl preview. */
export function MobileNativeChatComposerSendSlot({
  value,
  draftScopeKey,
  attachmentCount,
  followUp,
  steerHead,
  steerChord,
  canSend,
  sending,
  sendDisabled,
  attaching,
  stop,
  onSend,
  onWidth
}: {
  value: string
  draftScopeKey: string | null | undefined
  attachmentCount: number
  followUp: NativeChatSendFollowUp | null
  steerHead: MobileNativeChatSteerHead | undefined
  steerChord: Pick<MobileNativeChatSteerChordPreview, 'preview' | 'runPreview'>
  canSend: boolean
  sending: boolean
  sendDisabled: boolean
  /** An attachment still on its way. */
  attaching: boolean
  stop: { onStop?: () => void; held: boolean } | null
  onSend: (intent?: MobileNativeChatSendIntent, keepFocus?: boolean) => void
  /** The slot's width, which the idle pill's field stops short of. */
  onWidth: (width: number) => void
}): React.JSX.Element | null {
  const styles = useThemedStyles(stylesSheet)
  const guardStop = useMobileStopAfterSendGuard(sending, draftScopeKey)
  const showsStop = mobileNativeChatComposerShowsStop({
    canStop: stop !== null,
    sendBlocked: sendDisabled,
    canSend,
    sending,
    editing: attaching,
    draft: value,
    attachmentCount
  })
  const stopping = showsStop && stop !== null
  const preview =
    steerChord.preview && (steerChord.preview === 'steer-queued' || canSend)
  const control = stopping ? 'stop' : 'send'
  return (
    <View
      style={styles.trailingControls}
      onLayout={(event) => onWidth(event.nativeEvent.layout.width)}
    >
      {preview && steerChord.preview ? (
        // As desktop, the preview takes Send's slot at once, with no ease.
        <MobileNativeChatSteerPreviewButton
          preview={steerChord.preview}
          interrupts={steerHead?.interrupts === true}
          onPress={steerChord.runPreview}
        />
      ) : control ? (
        <MobileNativeChatControlSwap swapKey={control}>
          {stop && control === 'stop' ? (
            // Only this phone's own request holds Stop: a repeat is how a stuck stop escalates.
            <MobileNativeChatStopButton onStop={guardStop(stop.onStop)} held={stop.held} />
          ) : (
            <MobileNativeChatSendButton
              canSend={canSend}
              sending={sending}
              sendFollowUp={followUp}
              steerInterrupts={steerHead?.interrupts === true}
              onSend={onSend}
            />
          )}
        </MobileNativeChatControlSwap>
      ) : null}
    </View>
  )
}
