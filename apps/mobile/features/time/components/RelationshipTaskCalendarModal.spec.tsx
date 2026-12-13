import type {
  RelationshipSummary,
  RelationshipTask,
} from '@relationship-app/shared-types';
import React from 'react';
import renderer, { act, type ReactTestRenderer } from 'react-test-renderer';

import { RelationshipTaskCalendarModal } from './RelationshipTaskCalendarModal';

const makeTask = (
  overrides: Partial<RelationshipTask> = {},
): RelationshipTask => ({
  id: 'task-1',
  relationshipId: 'relationship-1',
  createdByUserId: 'user-1',
  name: 'Wash dishes',
  visibleToUserIds: ['user-1'],
  completableByUserIds: ['user-1'],
  createdAt: '2026-10-29T12:00:00.000Z',
  updatedAt: '2026-10-29T12:00:00.000Z',
  completedAt: '2026-10-30T12:00:00.000Z',
  ...overrides,
});

let mockCalendarTask = makeTask({
  completionMessage: 'The dishes are clean.',
});
let mockCalendarQueryIsLoading = false;
const mockRelationship: RelationshipSummary = {
  id: 'relationship-1',
  name: 'Shared space',
  shareCode: 'share-code',
  approvalPolicy: 'all_members',
  members: [
    {
      id: 'member-1',
      relationshipId: 'relationship-1',
      userId: 'user-1',
      displayName: 'Alex',
      role: 'owner',
      active: true,
    },
    {
      id: 'member-2',
      relationshipId: 'relationship-1',
      userId: 'user-2',
      displayName: 'Sam',
      role: 'member',
      active: true,
    },
  ],
  pendingJoinRequestCount: 0,
  createdAt: '2026-10-29T12:00:00.000Z',
  updatedAt: '2026-10-29T12:00:00.000Z',
};

jest.mock('theme-aware-expo-58', () => ({
  ThemeAwareSurface: 'SurfaceHost',
  ThemeAwareText: 'TextHost',
}));

jest.mock('@/components/ui/DateEntriesCalendarModal', () => {
  const React = jest.requireActual('react') as typeof import('react');

  return {
    DateEntriesCalendarModal: ({
      emptyCalendarText,
      getEntryDate,
      isCalendarLoading,
      renderEntry,
      title,
    }: {
      emptyCalendarText: string;
      getEntryDate: (entry: RelationshipTask) => string | undefined;
      isCalendarLoading: boolean;
      renderEntry: (entry: RelationshipTask) => React.ReactNode;
      title: string;
    }) =>
      React.createElement(
        'DateEntriesCalendarModalHost',
        {
          emptyCalendarText,
          isCalendarLoading,
          selectedEntryDate: getEntryDate(mockCalendarTask),
          title,
        },
        renderEntry(mockCalendarTask),
      ),
  };
});

jest.mock('@/components/ui/vstack', () => ({
  VStack: 'VStackHost',
}));

jest.mock('@/features/time/hooks/useTime', () => ({
  useRelationshipTaskCalendarQuery: () => ({
    data: undefined,
    error: null,
    isLoading: mockCalendarQueryIsLoading,
  }),
}));

jest.mock('@/utils/i18n', () => ({
  useI18n: () => ({ locale: 'en-US', t: (key: string) => key }),
}));

describe('RelationshipTaskCalendarModal', () => {
  let screen: ReactTestRenderer | undefined;

  afterEach(() => {
    screen?.unmount();
    screen = undefined;
    mockCalendarTask = makeTask({
      completionMessage: 'The dishes are clean.',
    });
    mockCalendarQueryIsLoading = false;
  });

  it('shows completed task metadata and its completion message', () => {
    mockCalendarTask = makeTask({
      completedByUserId: 'user-2',
      completionMessage: 'The dishes are clean.',
      dueDate: '2026-10-31T12:00:00.000Z',
    });

    act(() => {
      screen = renderer.create(
        <RelationshipTaskCalendarModal
          isVisible
          onClose={jest.fn()}
          relationship={mockRelationship}
          status="completed"
        />,
      );
    });
    const renderedText = screen!.root
      .findAll((instance) => String(instance.type) === 'TextHost')
      .map((instance) => instance.props.children);
    expect(renderedText).toContain(
      'time.completionMessage: The dishes are clean.',
    );
    expect(renderedText).toContain('time.completedBy: Sam');
    expect(
      renderedText.some((value) =>
        String(value).startsWith('time.taskDueDate:'),
      ),
    ).toBe(true);

    const calendar = screen!.root.findAll(
      (instance) => String(instance.type) === 'DateEntriesCalendarModalHost',
    )[0]!;
    expect(calendar.props.selectedEntryDate).toBe(mockCalendarTask.completedAt);
    expect(calendar.props.title).toBe('time.completedTasksCalendarTitle');
    expect(calendar.props.emptyCalendarText).toBe('time.emptyCompletedTasks');
    expect(calendar.props.isCalendarLoading).toBe(false);
  });

  it('omits optional metadata for older tasks and blank messages', () => {
    mockCalendarTask = makeTask({ completedAt: undefined });

    act(() => {
      screen = renderer.create(
        <RelationshipTaskCalendarModal
          isVisible
          onClose={jest.fn()}
          relationship={mockRelationship}
          status="completed"
        />,
      );
    });
    const renderedText = screen!.root
      .findAll((instance) => String(instance.type) === 'TextHost')
      .map((instance) => instance.props.children);
    expect(
      renderedText.some((value) =>
        String(value).startsWith('time.completedAt:'),
      ),
    ).toBe(false);
    expect(
      renderedText.some((value) =>
        String(value).startsWith('time.completionMessage:'),
      ),
    ).toBe(false);
    expect(
      renderedText.some((value) =>
        String(value).startsWith('time.completedBy:'),
      ),
    ).toBe(false);

    const calendar = screen!.root.findAll(
      (instance) => String(instance.type) === 'DateEntriesCalendarModalHost',
    )[0]!;
    expect(calendar.props.selectedEntryDate).toBeUndefined();

    act(() => screen!.unmount());
    screen = undefined;
    mockCalendarTask = makeTask({ completionMessage: '   ' });

    act(() => {
      screen = renderer.create(
        <RelationshipTaskCalendarModal
          isVisible
          onClose={jest.fn()}
          relationship={mockRelationship}
          status="completed"
        />,
      );
    });
    const blankMessageText = screen!.root
      .findAll((instance) => String(instance.type) === 'TextHost')
      .map((instance) => instance.props.children);
    expect(
      blankMessageText.some((value) =>
        String(value).startsWith('time.completionMessage:'),
      ),
    ).toBe(false);
  });

  it('shows incomplete task metadata and the loading state', () => {
    mockCalendarTask = makeTask({
      completedAt: undefined,
      completedByUserId: 'user-2',
      completionMessage: 'Should not be shown for an incomplete task.',
      dueDate: '2026-10-31T12:00:00.000Z',
    });
    mockCalendarQueryIsLoading = true;

    act(() => {
      screen = renderer.create(
        <RelationshipTaskCalendarModal
          isVisible
          onClose={jest.fn()}
          relationship={mockRelationship}
          status="incomplete"
        />,
      );
    });
    const renderedText = screen!.root
      .findAll((instance) => String(instance.type) === 'TextHost')
      .map((instance) => instance.props.children);

    expect(renderedText).toContain('time.createdBy: Alex');
    expect(
      renderedText.some((value) =>
        String(value).startsWith('time.dateCreated:'),
      ),
    ).toBe(true);
    expect(
      renderedText.some((value) =>
        String(value).startsWith('time.taskDueDate:'),
      ),
    ).toBe(true);
    expect(
      renderedText.some((value) =>
        String(value).startsWith('time.completedBy:'),
      ),
    ).toBe(false);
    expect(
      renderedText.some((value) =>
        String(value).startsWith('time.completionMessage:'),
      ),
    ).toBe(false);

    const calendar = screen!.root.findAll(
      (instance) => String(instance.type) === 'DateEntriesCalendarModalHost',
    )[0]!;
    expect(calendar.props.selectedEntryDate).toBe(mockCalendarTask.createdAt);
    expect(calendar.props.title).toBe('time.todoCalendarTitle');
    expect(calendar.props.emptyCalendarText).toBe('time.emptyTasks');
    expect(calendar.props.isCalendarLoading).toBe(true);
  });
});
