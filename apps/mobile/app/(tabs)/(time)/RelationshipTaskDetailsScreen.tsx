import type { RelationshipTaskEditableField } from '@relationship-app/shared-types';
import { Stack, useLocalSearchParams, useRouter } from 'expo-router';
import {
  startTransition,
  useOptimistic,
  useState,
  type ComponentProps,
  type ReactNode,
} from 'react';
import {
  DetailSwipeNavigator,
  ThemeAwareButton,
  ThemeAwareCardSurface,
  ThemeAwareLoadingIndicator,
  ThemeAwareScreen,
  ThemeAwareText,
} from 'theme-aware-expo-58';

import { EntityDeleteButton } from '@/components/ui/EntityDeleteButton';
import { HStack } from '@/components/ui/hstack';
import { VStack } from '@/components/ui/vstack';
import { CARD_ARTWORK } from '@/constants/cardArtwork';
import { AppRoutePaths, DetailNavigationSources } from '@/constants/navigation';
import { useOAuth2Auth } from '@/features/auth/OAuth2AuthProvider';
import { useRelationshipMembersQuery } from '@/features/payment-requests/hooks/usePaymentRequests';
import { getMemberDisplayName } from '@/features/relationships/utils';
import { TaskCompletionMessageModal } from '@/features/time/components/TaskCompletionMessageModal';
import { canUserCompleteRelationshipTask } from '@/features/time/filters';
import {
  useCompleteRelationshipTaskMutation,
  useDeleteRelationshipTaskMutation,
  useRelationshipTaskQuery,
} from '@/features/time/hooks/useTime';
import { useI18n } from '@/utils/i18n';
import { truncatePageTitle } from '@/utils/pageTitle';

function formatDateTime(value: string, locale: string) {
  return new Date(value).toLocaleString(locale);
}

function DetailField({
  children,
  label,
}: {
  children: ReactNode;
  label: string;
}) {
  return (
    <VStack space="xs">
      <ThemeAwareText fontWeight="$semibold" opacity={0.75} size="sm">
        {label}
      </ThemeAwareText>
      {children}
    </VStack>
  );
}

function DetailSection({
  backgroundImage,
  children,
  title,
}: {
  backgroundImage?: ComponentProps<
    typeof ThemeAwareCardSurface
  >['backgroundImage'];
  children: ReactNode;
  title: string;
}) {
  return (
    <ThemeAwareCardSurface
      backgroundImage={backgroundImage}
      borderRadius="$sm"
      p="$4"
    >
      <VStack space="md">
        <ThemeAwareText fontWeight="$bold" size="lg">
          {title}
        </ThemeAwareText>
        {children}
      </VStack>
    </ThemeAwareCardSurface>
  );
}

function renderScreenMessage(
  title: string,
  message: string,
  bottomContent?: ReactNode,
  showLoadingIndicator = false,
) {
  return (
    <>
      <Stack.Screen options={{ title }} />
      <ThemeAwareScreen bottomContent={bottomContent}>
        {showLoadingIndicator ? <ThemeAwareLoadingIndicator /> : null}
        <ThemeAwareText>{message}</ThemeAwareText>
      </ThemeAwareScreen>
    </>
  );
}

export default function RelationshipTaskDetailsScreen() {
  const { locale, t } = useI18n();
  const router = useRouter();
  const { isAuthenticated, user } = useOAuth2Auth();
  const params = useLocalSearchParams<{
    id?: string | string[];
    detailNavigationId?: string | string[];
    relationshipId?: string | string[];
    detailNavigationSource?: string | string[];
  }>();
  const taskId = Array.isArray(params.id) ? params.id[0] : params.id;
  const detailNavigationId = Array.isArray(params.detailNavigationId)
    ? params.detailNavigationId[0]
    : params.detailNavigationId;
  const relationshipId = Array.isArray(params.relationshipId)
    ? params.relationshipId[0]
    : params.relationshipId;
  const detailNavigationSource = Array.isArray(params.detailNavigationSource)
    ? params.detailNavigationSource[0]
    : params.detailNavigationSource;
  const taskQuery = useRelationshipTaskQuery(
    relationshipId,
    taskId,
    Boolean(user?.subject),
  );
  const task = taskQuery.data;
  const membersQuery = useRelationshipMembersQuery(
    task?.relationshipId,
    Boolean(user?.subject),
  );
  const completeMutation = useCompleteRelationshipTaskMutation(
    relationshipId ?? '',
  );
  const [isOptimisticallyCompleting, setOptimisticallyCompleting] =
    useOptimistic(false, (_current, next: boolean) => next);
  const [isCompletionMessageModalVisible, setCompletionMessageModalVisible] =
    useState(false);
  const isCompleting = completeMutation.isPending || isOptimisticallyCompleting;
  const deleteMutation = useDeleteRelationshipTaskMutation(relationshipId);
  const title = truncatePageTitle(task?.name?.trim() || t('time.taskDetails'));
  const returnToTaskList =
    detailNavigationSource === DetailNavigationSources.awaitingDecision
      ? AppRoutePaths.awaitingDecision
      : task?.completedAt
        ? AppRoutePaths.viewAllCompletedTasks
        : AppRoutePaths.viewAllIncompleteTasks;
  const backToTasksButton = (
    <ThemeAwareButton
      onPress={() => router.dismissTo(returnToTaskList)}
      variant="outline"
    >
      {task?.completedAt
        ? t('time.viewCompletedTasks')
        : t('time.viewAllTasks')}
    </ThemeAwareButton>
  );

  if (!isAuthenticated) {
    return renderScreenMessage(
      title,
      t('paymentRequests.signIn'),
      backToTasksButton,
    );
  }

  if (!user?.subject) {
    return renderScreenMessage(
      title,
      t('auth.profileUnavailable'),
      backToTasksButton,
    );
  }

  if (!taskId || !relationshipId) {
    return renderScreenMessage(
      title,
      t('time.taskNotFound'),
      backToTasksButton,
    );
  }

  if (taskQuery.isLoading) {
    return renderScreenMessage(
      title,
      t('common.loading'),
      backToTasksButton,
      true,
    );
  }

  if (taskQuery.error || !task) {
    return renderScreenMessage(
      title,
      taskQuery.error?.message ?? t('time.taskNotFound'),
      backToTasksButton,
    );
  }

  const memberList = membersQuery.data ?? [];
  const visibleTo =
    task.visibleToUserIds.length > 0
      ? task.visibleToUserIds
          .map((userId) => getMemberDisplayName(userId, memberList))
          .join(', ')
      : t('time.allMembers');
  const completableBy =
    task.completableByUserIds.length > 0
      ? task.completableByUserIds
          .map((userId) => getMemberDisplayName(userId, memberList))
          .join(', ')
      : t('time.allMembers');
  const canComplete = canUserCompleteRelationshipTask(task, user.subject);
  const canEdit = canComplete;
  const canDelete = task.createdByUserId === user.subject;
  const lastEditedFieldLabels: Record<RelationshipTaskEditableField, string> = {
    name: t('time.taskName'),
    description: t('time.taskDescription'),
    dueDate: t('time.taskDueDate'),
    reminderFrequencyDays: t('time.taskReminderFrequency'),
    visibleToUserIds: t('time.taskVisibleTo'),
    completableByUserIds: t('time.taskCompletableBy'),
  };
  const lastEditedChanges = (task.lastEditedFields ?? [])
    .map((field) => lastEditedFieldLabels[field])
    .join(', ');
  const completeTask = (completionMessage?: string) => {
    setCompletionMessageModalVisible(false);
    startTransition(async () => {
      setOptimisticallyCompleting(true);
      try {
        await completeMutation.mutateAsync({
          taskId: task.id,
          completionMessage,
        });
      } catch {
        // The mutation error is rendered below.
      }
    });
  };

  return (
    <>
      <Stack.Screen options={{ title }} />
      <ThemeAwareScreen
        bottomContent={
          <VStack space="sm">
            <HStack space="sm">
              <ThemeAwareButton
                flex={1}
                onPress={() => router.dismissTo(returnToTaskList)}
                variant="outline"
              >
                {task.completedAt
                  ? t('time.viewCompletedTasks')
                  : t('time.viewAllTasks')}
              </ThemeAwareButton>
              {canEdit ? (
                <ThemeAwareButton
                  flex={1}
                  onPress={() =>
                    router.push({
                      pathname: AppRoutePaths.editTask,
                      params: {
                        id: task.id,
                        relationshipId: task.relationshipId,
                        ...(detailNavigationId ? { detailNavigationId } : {}),
                        ...(detailNavigationSource
                          ? { detailNavigationSource }
                          : {}),
                      },
                    })
                  }
                >
                  {t('time.editTask')}
                </ThemeAwareButton>
              ) : canDelete ? (
                <EntityDeleteButton
                  disabled={deleteMutation.isPending}
                  flex={1}
                  onDelete={() =>
                    deleteMutation.mutate(task.id, {
                      onSuccess: () => router.dismissTo(returnToTaskList),
                    })
                  }
                />
              ) : null}
            </HStack>
            {canComplete || (canEdit && canDelete) ? (
              <HStack space="sm">
                {canComplete ? (
                  <ThemeAwareButton
                    flex={1}
                    isDisabled={isCompleting || isCompletionMessageModalVisible}
                    onPress={() => setCompletionMessageModalVisible(true)}
                    variant="outline"
                  >
                    {isCompleting
                      ? t('time.completingTask')
                      : t('time.markComplete')}
                  </ThemeAwareButton>
                ) : null}
                {canEdit && canDelete ? (
                  <EntityDeleteButton
                    disabled={deleteMutation.isPending}
                    flex={1}
                    onDelete={() =>
                      deleteMutation.mutate(task.id, {
                        onSuccess: () => router.dismissTo(returnToTaskList),
                      })
                    }
                  />
                ) : null}
              </HStack>
            ) : null}
          </VStack>
        }
      >
        <DetailSwipeNavigator
          itemId={detailNavigationId ?? task.id}
          source={detailNavigationSource}
        >
          <VStack space="md">
            <DetailSection
              backgroundImage={CARD_ARTWORK.planning}
              title={t('time.taskDetails')}
            >
              <DetailField label={t('time.taskName')}>
                <ThemeAwareText fontWeight="$bold" size="lg">
                  {task.name}
                </ThemeAwareText>
              </DetailField>
              {task.description ? (
                <DetailField label={t('time.taskDescription')}>
                  <ThemeAwareText>{task.description}</ThemeAwareText>
                </DetailField>
              ) : null}
              {task.dueDate ? (
                <DetailField label={t('time.taskDueDate')}>
                  <ThemeAwareText>
                    {formatDateTime(task.dueDate, locale)}
                  </ThemeAwareText>
                </DetailField>
              ) : null}
              {task.dueDate ? (
                <DetailField label={t('time.taskReminderFrequency')}>
                  <ThemeAwareText>
                    {task.reminderFrequencyDays ?? 1}
                  </ThemeAwareText>
                </DetailField>
              ) : null}
            </DetailSection>
            <DetailSection title={t('time.taskAccess')}>
              <DetailField label={t('time.taskVisibleTo')}>
                <ThemeAwareText>{visibleTo}</ThemeAwareText>
              </DetailField>
              <DetailField label={t('time.taskCompletableBy')}>
                <ThemeAwareText>{completableBy}</ThemeAwareText>
              </DetailField>
            </DetailSection>
            <DetailSection title={t('time.taskCompletionDetails')}>
              <DetailField label={t('time.completedAt')}>
                <ThemeAwareText>
                  {task.completedAt
                    ? formatDateTime(task.completedAt, locale)
                    : t('time.notCompletedYet')}
                </ThemeAwareText>
              </DetailField>
              {task.completedByUserId ? (
                <DetailField label={t('time.completedBy')}>
                  <ThemeAwareText>
                    {getMemberDisplayName(task.completedByUserId, memberList)}
                  </ThemeAwareText>
                </DetailField>
              ) : null}
              {task.completedAt && task.completionMessage?.trim() ? (
                <DetailField label={t('time.completionMessage')}>
                  <ThemeAwareText>
                    {task.completionMessage.trim()}
                  </ThemeAwareText>
                </DetailField>
              ) : null}
            </DetailSection>
            <DetailSection title={t('time.taskActivity')}>
              <DetailField label={t('time.createdBy')}>
                <ThemeAwareText>
                  {getMemberDisplayName(task.createdByUserId, memberList)}
                </ThemeAwareText>
              </DetailField>
              <DetailField label={t('time.recordedAt')}>
                <ThemeAwareText>
                  {formatDateTime(task.createdAt, locale)}
                </ThemeAwareText>
              </DetailField>
              {task.updatedByUserId ? (
                <DetailField label={t('time.lastEditedBy')}>
                  <ThemeAwareText>
                    {getMemberDisplayName(task.updatedByUserId, memberList)}
                  </ThemeAwareText>
                </DetailField>
              ) : null}
              {task.lastEditedAt ? (
                <DetailField label={t('time.lastEditedAt')}>
                  <ThemeAwareText>
                    {formatDateTime(task.lastEditedAt, locale)}
                  </ThemeAwareText>
                </DetailField>
              ) : null}
              {lastEditedChanges ? (
                <DetailField label={t('time.lastEditedChanges')}>
                  <ThemeAwareText>{lastEditedChanges}</ThemeAwareText>
                </DetailField>
              ) : null}
            </DetailSection>
            {!canComplete && !task.completedAt ? (
              <ThemeAwareText>{t('time.cannotCompleteTask')}</ThemeAwareText>
            ) : null}
            {completeMutation.error ? (
              <ThemeAwareText color="$error600">
                {completeMutation.error.message || t('time.taskCompleteError')}
              </ThemeAwareText>
            ) : null}
            {deleteMutation.error ? (
              <ThemeAwareText color="$error600">
                {deleteMutation.error.message}
              </ThemeAwareText>
            ) : null}
            {membersQuery.error ? (
              <ThemeAwareText color="$error600">
                {membersQuery.error.message}
              </ThemeAwareText>
            ) : null}
          </VStack>
        </DetailSwipeNavigator>
      </ThemeAwareScreen>
      <TaskCompletionMessageModal
        isVisible={isCompletionMessageModalVisible}
        onClose={() => setCompletionMessageModalVisible(false)}
        onComplete={completeTask}
      />
    </>
  );
}
