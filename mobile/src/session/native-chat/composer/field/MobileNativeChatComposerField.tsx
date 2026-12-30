import { Text, TextInput } from 'react-native'
import {
  mobileNativeChatComposerSkillStylesSheet,
  type MobileNativeChatComposerFieldProps
} from './mobile-native-chat-composer-field-skill'
import {
  composerInputStylesSheet,
  MESSAGE_MAX_HEIGHT,
  MESSAGE_MIN_HEIGHT
} from '../../../../components/composer-input/composer-input-styles'
import { useThemedStyles } from '../../../../theme/themed-styles'

export function MobileNativeChatComposerField({
  value,
  skillToken,
  placeholder,
  ref,
  onKeyboardSubmit: _onKeyboardSubmit,
  onAcceptSuggestion: _onAcceptSuggestion,
  onWebPaste: _onWebPaste,
  minHeight,
  maxHeight,
  mentionBots: _mentionBots,
  imageCount: _imageCount,
  roomMentions: _roomMentions,
  draftScopeKey: _draftScopeKey,
  ...props
}: MobileNativeChatComposerFieldProps) {
  const styles = useThemedStyles(mobileNativeChatComposerSkillStylesSheet)
  const composerInputStyles = useThemedStyles(composerInputStylesSheet)
  // As on the web, a cap only lowers the field's own.
  const heightCap =
    maxHeight === undefined ? MESSAGE_MAX_HEIGHT : Math.min(maxHeight, MESSAGE_MAX_HEIGHT)
  const cap = maxHeight === undefined ? null : { maxHeight: heightCap }
  const floor =
    minHeight === undefined
      ? null
      : { minHeight: Math.min(Math.max(minHeight, MESSAGE_MIN_HEIGHT), heightCap) }
  // Keep one tree so a skill coming and going cannot remount the field and drop focus.
  return skillToken ? (
    <TextInput
      ref={ref}
      style={[composerInputStyles.messageText, floor, cap]}
      placeholder={placeholder}
      {...props}
    >
      <Text style={styles.token}>{skillToken}</Text>
      {value.slice(skillToken.length)}
    </TextInput>
  ) : (
    <TextInput
      ref={ref}
      value={value}
      style={[composerInputStyles.messageText, floor, cap]}
      placeholder={placeholder}
      {...props}
    />
  )
}
