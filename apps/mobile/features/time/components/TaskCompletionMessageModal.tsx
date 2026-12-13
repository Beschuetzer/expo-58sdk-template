import { MAX_TASK_COMPLETION_MESSAGE_LENGTH } from '@relationship-app/shared-types';
import { useState } from 'react';
import {
  ThemeAwareInput,
  ThemeAwareText,
  ThemedModal,
} from 'theme-aware-expo-58';

import { VStack } from '@/components/ui/vstack';
import { useI18n } from '@/utils/i18n';

type TaskCompletionMessageModalProps = {
  isVisible: boolean;
  onClose: () => void;
  onComplete: (completionMessage?: string) => void;
};

export function TaskCompletionMessageModal({
  isVisible,
  onClose,
  onComplete,
}: TaskCompletionMessageModalProps) {
  const { t } = useI18n();
  const [message, setMessage] = useState('');

  const close = () => {
    setMessage('');
    onClose();
  };
  const complete = () => {
    const completionMessage = message.trim();
    setMessage('');
    onComplete(completionMessage || undefined);
  };

  return (
    <ThemedModal
      cancelButton={{ onPress: close, text: t('common.cancel') }}
      confirmButton={{
        onPress: complete,
        text: t('time.markComplete'),
      }}
      isVisible={isVisible}
      onClose={close}
      title={t('time.completionMessageTitle')}
    >
      <VStack space="sm">
        <ThemeAwareText>{t('time.completionMessageHint')}</ThemeAwareText>
        <ThemeAwareInput
          inputFieldProps={{
            accessibilityLabel: t('time.completionMessage'),
            maxLength: MAX_TASK_COMPLETION_MESSAGE_LENGTH,
            multiline: true,
            placeholder: t('time.completionMessagePlaceholder'),
            textAlignVertical: 'top',
          }}
          inputProps={{ height: 160 }}
          onChangeText={setMessage}
          value={message}
        />
      </VStack>
    </ThemedModal>
  );
}
