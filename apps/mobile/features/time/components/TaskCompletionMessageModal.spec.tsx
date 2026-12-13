import { MAX_TASK_COMPLETION_MESSAGE_LENGTH } from '@relationship-app/shared-types';
import React from 'react';
import renderer, { act, type ReactTestRenderer } from 'react-test-renderer';

import { TaskCompletionMessageModal } from './TaskCompletionMessageModal';

jest.mock('theme-aware-expo-58', () => ({
  ThemeAwareInput: 'ThemeAwareInputHost',
  ThemeAwareText: 'ThemeAwareTextHost',
  ThemedModal: 'ThemedModalHost',
}));

jest.mock('@/components/ui/vstack', () => ({
  VStack: 'VStackHost',
}));

jest.mock('@/utils/i18n', () => ({
  useI18n: () => ({ t: (key: string) => key }),
}));

describe('TaskCompletionMessageModal', () => {
  let screen: ReactTestRenderer | undefined;

  afterEach(() => {
    screen?.unmount();
    screen = undefined;
  });

  it('trims and submits an optional completion message', () => {
    const onClose = jest.fn();
    const onComplete = jest.fn();

    act(() => {
      screen = renderer.create(
        <TaskCompletionMessageModal
          isVisible
          onClose={onClose}
          onComplete={onComplete}
        />,
      );
    });

    const modal = screen!.root.find(
      (instance) => String(instance.type) === 'ThemedModalHost',
    );
    const input = screen!.root.find(
      (instance) => String(instance.type) === 'ThemeAwareInputHost',
    );
    expect(modal.props.title).toBe('time.completionMessageTitle');
    expect(input.props.inputFieldProps).toMatchObject({
      maxLength: MAX_TASK_COMPLETION_MESSAGE_LENGTH,
      multiline: true,
      textAlignVertical: 'top',
    });
    expect(input.props.inputProps).toEqual({ height: 160 });

    act(() => input.props.onChangeText('  Put away the groceries.  '));
    act(() => modal.props.confirmButton.onPress());

    expect(onComplete).toHaveBeenCalledWith('Put away the groceries.');
    expect(onClose).not.toHaveBeenCalled();
  });

  it('submits without a message when blank and closes without completing on cancel', () => {
    const onClose = jest.fn();
    const onComplete = jest.fn();

    act(() => {
      screen = renderer.create(
        <TaskCompletionMessageModal
          isVisible
          onClose={onClose}
          onComplete={onComplete}
        />,
      );
    });

    let modal = screen!.root.find(
      (instance) => String(instance.type) === 'ThemedModalHost',
    );
    const input = screen!.root.find(
      (instance) => String(instance.type) === 'ThemeAwareInputHost',
    );
    act(() => input.props.onChangeText('   '));
    act(() => modal.props.confirmButton.onPress());
    expect(onComplete).toHaveBeenCalledWith(undefined);

    act(() => {
      screen!.update(
        <TaskCompletionMessageModal
          isVisible
          onClose={onClose}
          onComplete={onComplete}
        />,
      );
    });
    modal = screen!.root.find(
      (instance) => String(instance.type) === 'ThemedModalHost',
    );
    act(() => modal.props.cancelButton.onPress());

    expect(onClose).toHaveBeenCalledTimes(1);
    expect(onComplete).toHaveBeenCalledTimes(1);
  });
});
