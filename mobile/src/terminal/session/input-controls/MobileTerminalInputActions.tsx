import { useState } from 'react'
import { ActivityIndicator, Pressable, View, type StyleProp, type ViewStyle } from 'react-native'
import { ChevronDown, Keyboard as KeyboardIcon, Plus } from 'lucide-react-native'
import { ActionSheetModal } from '../../../components/sheets/ActionSheetModal'
import { mobileNativeChatAttachActions } from '../../../session/native-chat/composer/attachments/mobile-native-chat-attach-actions'
import { stylesSheet as sessionStylesSheet } from '../../../session/mobile-session-styles'
import {
  COMPOSER_CONTROL_HIT_SLOP,
  composerInputStylesSheet
} from '../../../components/composer-input/composer-input-styles'
import { useMobileTranslation } from '../../../i18n/use-mobile-translation'
import { useMobileColors } from '../../../theme/use-mobile-color-scheme'
import { useThemedStyles } from '../../../theme/themed-styles'

type MobileTerminalLeadingButtonProps = {
  readonly canSend: boolean
  readonly isAttaching: boolean
  /** The keyboard is up: the slot hides it instead, so neither the field nor the key row moves. */
  readonly keyboardUp: boolean
  readonly buttonStyle: StyleProp<ViewStyle>
  readonly disabledButtonStyle: StyleProp<ViewStyle>
  readonly onAttachImage: () => void
  readonly onAttachFile: () => void
  readonly onDismissKeyboard: () => void
}

/** The field's leading slot: + for a photo or file, or hide-keyboard while the keyboard is up. */
export function MobileTerminalLeadingButton({
  canSend,
  isAttaching,
  keyboardUp,
  buttonStyle,
  disabledButtonStyle,
  onAttachImage,
  onAttachFile,
  onDismissKeyboard
}: MobileTerminalLeadingButtonProps) {
  const sessionStyles = useThemedStyles(sessionStylesSheet)
  const composerInputStyles = useThemedStyles(composerInputStylesSheet)
  const colors = useMobileColors()
  const t = useMobileTranslation()
  const [attachOpen, setAttachOpen] = useState(false)
  if (keyboardUp) {
    return (
      <Pressable
        style={({ pressed }) => [buttonStyle, pressed && composerInputStyles.pressed]}
        hitSlop={COMPOSER_CONTROL_HIT_SLOP}
        onPress={onDismissKeyboard}
        accessibilityRole="button"
        accessibilityLabel={t('session.accessoryKeys.dismissKeyboard', 'Dismiss keyboard')}
      >
        <View style={sessionStyles.keyboardDismissGlyph}>
          <KeyboardIcon size={15} color={colors.textPrimary} strokeWidth={2} />
          <ChevronDown
            size={10}
            color={colors.textPrimary}
            strokeWidth={2.5}
            style={sessionStyles.keyboardDismissChevron}
          />
        </View>
      </Pressable>
    )
  }
  return (
    <>
      <Pressable
        style={({ pressed }) => [
          buttonStyle,
          pressed && composerInputStyles.pressed,
          (!canSend || isAttaching) && disabledButtonStyle
        ]}
        disabled={!canSend || isAttaching}
        hitSlop={COMPOSER_CONTROL_HIT_SLOP}
        onPress={() => setAttachOpen(true)}
        accessibilityRole="button"
        accessibilityLabel={
          isAttaching
            ? t('session.terminalLiveInputStatus.uploading', 'Uploading…')
            : t('session.terminalInputActions.attach', 'Attach a photo or file')
        }
      >
        {isAttaching ? (
          <ActivityIndicator size="small" color={colors.textSecondary} />
        ) : (
          <Plus size={19} color={colors.textPrimary} strokeWidth={2} />
        )}
      </Pressable>
      {/* Uploads go through host RPC, so remote and SSH terminals attach the same way as local ones. */}
      <ActionSheetModal
        visible={attachOpen}
        onClose={() => setAttachOpen(false)}
        actions={mobileNativeChatAttachActions({
          onPhotos: onAttachImage,
          onFiles: onAttachFile,
          t
        })}
      />
    </>
  )
}

/** The toolbar's keyboard key: shows the keyboard for the terminal, or hides it while it's up. */
export function MobileTerminalKeyboardToggle({
  canSend,
  keyboardUp,
  buttonStyle,
  disabledButtonStyle,
  onShowKeyboard,
  onDismissKeyboard
}: {
  readonly canSend: boolean
  readonly keyboardUp: boolean
  readonly buttonStyle: StyleProp<ViewStyle>
  readonly disabledButtonStyle: StyleProp<ViewStyle>
  readonly onShowKeyboard: () => void
  readonly onDismissKeyboard: () => void
}) {
  const sessionStyles = useThemedStyles(sessionStylesSheet)
  const composerInputStyles = useThemedStyles(composerInputStylesSheet)
  const colors = useMobileColors()
  const t = useMobileTranslation()
  const off = !keyboardUp && !canSend
  return (
    <Pressable
      style={({ pressed }) => [
        buttonStyle,
        pressed && composerInputStyles.pressed,
        off && disabledButtonStyle
      ]}
      disabled={off}
      onPress={keyboardUp ? onDismissKeyboard : onShowKeyboard}
      accessibilityRole="button"
      accessibilityLabel={
        keyboardUp
          ? t('session.accessoryKeys.dismissKeyboard', 'Dismiss keyboard')
          : t('session.terminalToolbar.showKeyboard', 'Show keyboard')
      }
    >
      {keyboardUp ? (
        <View style={sessionStyles.keyboardDismissGlyph}>
          <KeyboardIcon size={18} color={colors.textPrimary} strokeWidth={2} />
          <ChevronDown
            size={10}
            color={colors.textPrimary}
            strokeWidth={2.5}
            style={sessionStyles.keyboardDismissChevron}
          />
        </View>
      ) : (
        <KeyboardIcon size={20} color={colors.textPrimary} strokeWidth={2} />
      )}
    </Pressable>
  )
}
