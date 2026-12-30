import type { ReactNode, RefObject } from 'react'
import type { StyleProp, TextInputInstance, ViewStyle } from 'react-native'
import type { AgentJournalFreeTextInput } from '../../../../../../src/shared/agent-session/journal/agent-session-journal-types'
import { MessageBox } from '../../../../components/composer-input/MessageBox'
import { useMobileTranslation } from '../../../../i18n/use-mobile-translation'
import { useMobileComposerFocus } from '../../composer/drafts/mobile-native-chat-draft-inputs'

export function AskOtherInput({
  inputRef,
  style,
  value,
  index,
  freeTextInput,
  answerLines,
  autoFocus,
  attachButton,
  onFocus,
  onSubmitEditing,
  stripEdit,
  setOther
}: {
  inputRef: RefObject<TextInputInstance | null>
  style: StyleProp<ViewStyle>
  value: string
  index: number
  freeTextInput: AgentJournalFreeTextInput | undefined
  answerLines: { min: number; max: number } | undefined
  autoFocus: boolean
  attachButton: ReactNode | null
  onFocus: () => void
  onSubmitEditing: () => void
  stripEdit: (before: string, after: string) => string
  setOther: (
    qi: number,
    next: string | ((current: string) => string),
    draftOnly?: boolean
  ) => boolean
}): React.JSX.Element {
  const t = useMobileTranslation()
  const { fieldFocusProps } = useMobileComposerFocus(null)
  return (
    <MessageBox
      inputRef={inputRef}
      onFocus={() => {
        fieldFocusProps.onFocus()
        onFocus()
      }}
      onBlur={fieldFocusProps.onBlur}
      style={style}
      value={value}
      onChangeText={(next) => setOther(index, stripEdit(value, next))}
      placeholder={
        freeTextInput?.placeholder ?? t('chat.ask.answerPlaceholder', 'Type your answer')
      }
      multiline={freeTextInput ? freeTextInput.multiline === true : true}
      lines={answerLines}
      onSubmitEditing={onSubmitEditing}
      autoFocus={autoFocus}
      leading={attachButton ?? undefined}
    />
  )
}
