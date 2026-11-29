import { useLocalSearchParams } from 'expo-router';
import React, { useMemo, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  Pressable,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { GlassCard } from '@/components/glass-card';
import { Icon } from '@/components/icon';
import { ScreenHeader } from '@/components/screen-header';
import { CategoryBadge, PriorityBadge } from '@/components/task-badges';
import { TaskFormModal } from '@/components/task-form-modal';
import { Colors, Radii, Shadows, Spacing } from '@/constants/theme';
import { useTasks } from '@/hooks/use-tasks';
import {
  formatDueLabel,
  formatLongDate,
  formatWeekRange,
  getWeekDays,
  isOverdue,
  isSameDay,
  startOfDay,
  toDateInput,
} from '@/utils/dates';

const WEEKDAYS = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];

const PRIORITY_ACCENT = {
  high: '#F43F5E',
  medium: '#F59E0B',
  low: '#22C55E',
};

function getMonthDays(year, month) {
  const firstDay = new Date(year, month, 1);
  const lastDay = new Date(year, month + 1, 0);

  let firstDayIndex = firstDay.getDay() - 1;
  if (firstDayIndex === -1) firstDayIndex = 6;

  const days = [];

  const prevMonthLastDay = new Date(year, month, 0).getDate();
  for (let i = firstDayIndex - 1; i >= 0; i--) {
    days.push({
      date: new Date(year, month - 1, prevMonthLastDay - i),
      isCurrentMonth: false,
    });
  }

  for (let d = 1; d <= lastDay.getDate(); d++) {
    days.push({
      date: new Date(year, month, d),
      isCurrentMonth: true,
    });
  }

  const remaining = (7 - (days.length % 7)) % 7;
  for (let i = 1; i <= remaining; i++) {
    days.push({
      date: new Date(year, month + 1, i),
      isCurrentMonth: false,
    });
  }

  return days;
}

export default function CalendarScreen() {
  const params = useLocalSearchParams();
  const { tasks, loading, refreshing, refreshTasks, createTask, updateTask, toggleTask, deleteTask } =
    useTasks();

  const [selectedDate, setSelectedDate] = useState(() => {
    if (params?.date && typeof params.date === 'string') {
      const parsed = new Date(params.date);
      if (!Number.isNaN(parsed.getTime())) return parsed;
    }
    return startOfDay(new Date());
  });

  const [viewMode, setViewMode] = useState('week');
  const [weekOffset, setWeekOffset] = useState(0);
  const [viewMonth, setViewMonth] = useState(() => new Date().getMonth());
  const [viewYear, setViewYear] = useState(() => new Date().getFullYear());

  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingTask, setEditingTask] = useState(null);

  const today = useMemo(() => startOfDay(new Date()), []);
  const selectedDateStr = useMemo(() => toDateInput(selectedDate), [selectedDate]);

  const taskCountByDate = useMemo(() => {
    const counts = {};
    tasks.forEach((t) => {
      if (t.dueDate) {
        const dStr = toDateInput(t.dueDate);
        if (dStr) {
          counts[dStr] = (counts[dStr] || 0) + 1;
        }
      }
    });
    return counts;
  }, [tasks]);

  const selectedDayTasks = useMemo(() => {
    return tasks.filter((t) => {
      if (!t.dueDate) return false;
      return toDateInput(t.dueDate) === selectedDateStr;
    });
  }, [tasks, selectedDateStr]);

  const weekDays = useMemo(() => getWeekDays(weekOffset, today), [weekOffset, today]);
  const monthDays = useMemo(() => getMonthDays(viewYear, viewMonth), [viewYear, viewMonth]);

  const monthLabel = useMemo(() => {
    return new Date(viewYear, viewMonth, 1).toLocaleDateString('en-US', {
      month: 'long',
      year: 'numeric',
    });
  }, [viewYear, viewMonth]);

  function jumpToToday() {
    const now = startOfDay(new Date());
    setSelectedDate(now);
    setWeekOffset(0);
    setViewMonth(now.getMonth());
    setViewYear(now.getFullYear());
  }

  function prevMonth() {
    if (viewMonth === 0) {
      setViewMonth(11);
      setViewYear((y) => y - 1);
    } else {
      setViewMonth((m) => m - 1);
    }
  }

  function nextMonth() {
    if (viewMonth === 11) {
      setViewMonth(0);
      setViewYear((y) => y + 1);
    } else {
      setViewMonth((m) => m + 1);
    }
  }

  function prevWeek() {
    setWeekOffset((w) => w - 1);
  }

  function nextWeek() {
    setWeekOffset((w) => w + 1);
  }

  function handleSelectDate(date) {
    setSelectedDate(startOfDay(date));
    setViewMonth(date.getMonth());
    setViewYear(date.getFullYear());
  }

  function openNewTask() {
    setEditingTask(null);
    setIsModalOpen(true);
  }

  function openEditTask(task) {
    setEditingTask(task);
    setIsModalOpen(true);
  }

  async function handleSaveTask(payload) {
    if (editingTask) {
      await updateTask(editingTask._id, payload);
    } else {
      await createTask({
        ...payload,
        dueDate: payload.dueDate || `${selectedDateStr}T12:00:00.000Z`,
      });
    }
  }

  function confirmDelete(task) {
    Alert.alert('Delete Task', `Are you sure you want to delete "${task.title}"?`, [
      { text: 'Cancel', style: 'cancel' },
      { text: 'Delete', style: 'destructive', onPress: () => deleteTask(task._id) },
    ]);
  }

  return (
    <SafeAreaView style={styles.safeArea} edges={['top']}>
      <ScrollView
        style={styles.flex}
        contentContainerStyle={styles.content}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={refreshTasks}
            tintColor={Colors.light.primary}
          />
        }>
        {/* Screen Header */}
        <ScreenHeader
          title="Calendar"
          subtitle={formatLongDate(selectedDate)}
        />

        {/* View Switcher & Jump to Today Bar */}
        <View style={styles.controlBar}>
          <View style={styles.viewToggleGroup}>
            <Pressable
              style={[styles.toggleBtn, viewMode === 'week' && styles.toggleBtnActive]}
              onPress={() => setViewMode('week')}>
              <Text
                style={[styles.toggleBtnText, viewMode === 'week' && styles.toggleBtnTextActive]}>
                Week
              </Text>
            </Pressable>
            <Pressable
              style={[styles.toggleBtn, viewMode === 'month' && styles.toggleBtnActive]}
              onPress={() => setViewMode('month')}>
              <Text
                style={[styles.toggleBtnText, viewMode === 'month' && styles.toggleBtnTextActive]}>
                Month
              </Text>
            </Pressable>
          </View>

          <Pressable style={styles.todayBtn} onPress={jumpToToday}>
            <Icon ios="arrow.counterclockwise" android="replay" size={14} color={Colors.light.primary} />
            <Text style={styles.todayBtnText}>Today</Text>
          </Pressable>
        </View>

        {/* Calendar Card */}
        <GlassCard style={styles.calendarCard}>
          {viewMode === 'week' ? (
            <View>
              <View style={styles.navRow}>
                <Pressable onPress={prevWeek} hitSlop={8} style={styles.navArrow}>
                  <Icon ios="chevron.left" android="chevron_left" size={20} color={Colors.light.text} />
                </Pressable>
                <Text style={styles.navRangeText}>{formatWeekRange(weekDays)}</Text>
                <Pressable onPress={nextWeek} hitSlop={8} style={styles.navArrow}>
                  <Icon ios="chevron.right" android="chevron_right" size={20} color={Colors.light.text} />
                </Pressable>
              </View>

              <View style={styles.weekRow}>
                {weekDays.map((day) => {
                  const isSelected = isSameDay(day, selectedDate);
                  const isDayToday = isSameDay(day, today);
                  const dStr = toDateInput(day);
                  const taskCount = taskCountByDate[dStr] || 0;

                  return (
                    <Pressable
                      key={day.toISOString()}
                      style={[
                        styles.dayCol,
                        isSelected && styles.dayColSelected,
                        isDayToday && !isSelected && styles.dayColToday,
                      ]}
                      onPress={() => handleSelectDate(day)}>
                      <Text
                        style={[
                          styles.weekdayLabel,
                          isSelected && styles.weekdayLabelSelected,
                          isDayToday && styles.weekdayLabelToday,
                        ]}>
                        {day.toLocaleDateString('en-US', { weekday: 'narrow' })}
                      </Text>
                      <View
                        style={[
                          styles.dayNumWrap,
                          isSelected && styles.dayNumWrapSelected,
                        ]}>
                        <Text
                          style={[
                            styles.dayNum,
                            isSelected && styles.dayNumSelected,
                            isDayToday && !isSelected && styles.dayNumToday,
                          ]}>
                          {day.getDate()}
                        </Text>
                      </View>
                      {taskCount > 0 ? (
                        <View style={styles.dotContainer}>
                          <View
                            style={[
                              styles.taskDot,
                              isSelected ? styles.taskDotSelected : styles.taskDotDefault,
                            ]}
                          />
                        </View>
                      ) : (
                        <View style={styles.dotPlaceholder} />
                      )}
                    </Pressable>
                  );
                })}
              </View>
            </View>
          ) : (
            <View>
              <View style={styles.navRow}>
                <Pressable onPress={prevMonth} hitSlop={8} style={styles.navArrow}>
                  <Icon ios="chevron.left" android="chevron_left" size={20} color={Colors.light.text} />
                </Pressable>
                <Text style={styles.navRangeText}>{monthLabel}</Text>
                <Pressable onPress={nextMonth} hitSlop={8} style={styles.navArrow}>
                  <Icon ios="chevron.right" android="chevron_right" size={20} color={Colors.light.text} />
                </Pressable>
              </View>

              <View style={styles.weekdaysHeader}>
                {WEEKDAYS.map((wd) => (
                  <Text key={wd} style={styles.monthWeekdayText}>
                    {wd}
                  </Text>
                ))}
              </View>

              <View style={styles.monthGrid}>
                {monthDays.map(({ date, isCurrentMonth }, idx) => {
                  const isSelected = isSameDay(date, selectedDate);
                  const isDayToday = isSameDay(date, today);
                  const dStr = toDateInput(date);
                  const taskCount = taskCountByDate[dStr] || 0;

                  return (
                    <Pressable
                      key={idx}
                      style={[
                        styles.monthCell,
                        isSelected && styles.monthCellSelected,
                        isDayToday && !isSelected && styles.monthCellToday,
                      ]}
                      onPress={() => handleSelectDate(date)}>
                      <Text
                        style={[
                          styles.monthCellDayText,
                          !isCurrentMonth && styles.monthCellOutsideText,
                          isSelected && styles.monthCellDayTextSelected,
                          isDayToday && !isSelected && styles.monthCellDayTodayText,
                        ]}>
                        {date.getDate()}
                      </Text>
                      {taskCount > 0 ? (
                        <View
                          style={[
                            styles.monthDot,
                            isSelected ? styles.taskDotSelected : styles.taskDotDefault,
                          ]}
                        />
                      ) : (
                        <View style={styles.dotPlaceholder} />
                      )}
                    </Pressable>
                  );
                })}
              </View>
            </View>
          )}
        </GlassCard>

        {/* Selected Date Header & Add Task Action */}
        <View style={styles.tasksHeaderRow}>
          <View>
            <Text style={styles.tasksHeaderTitle}>
              {isSameDay(selectedDate, today) ? "Today's Schedule" : 'Scheduled Tasks'}
            </Text>
            <Text style={styles.tasksHeaderSubtitle}>
              {selectedDayTasks.length} {selectedDayTasks.length === 1 ? 'task' : 'tasks'} for this day
            </Text>
          </View>

          <Pressable style={styles.addTaskBtn} onPress={openNewTask}>
            <Icon ios="plus" android="add" size={16} color="#FFFFFF" />
            <Text style={styles.addTaskBtnText}>Add Task</Text>
          </Pressable>
        </View>

        {/* Task List for Selected Date */}
        {loading && selectedDayTasks.length === 0 ? (
          <ActivityIndicator color={Colors.light.primary} style={{ marginTop: 24 }} />
        ) : selectedDayTasks.length === 0 ? (
          <GlassCard style={styles.emptyCard}>
            <View style={styles.emptyIconWrap}>
              <Icon ios="calendar.badge.clock" android="event_available" size={32} color={Colors.light.primary} />
            </View>
            <Text style={styles.emptyTitle}>No tasks for this date</Text>
            <Text style={styles.emptyDesc}>
              Tap the button below to schedule an event or task for {selectedDate.toLocaleDateString('en-US', { month: 'short', day: 'numeric' })}.
            </Text>
            <Pressable style={styles.emptyAddBtn} onPress={openNewTask}>
              <Icon ios="plus.circle.fill" android="add_circle" size={18} color="#FFFFFF" />
              <Text style={styles.emptyAddBtnText}>Schedule for this Day</Text>
            </Pressable>
          </GlassCard>
        ) : (
          <View style={styles.taskList}>
            {selectedDayTasks.map((task) => {
              const overdue = isOverdue(task);
              const accent = PRIORITY_ACCENT[task.priority] || Colors.light.primary;

              return (
                <View
                  key={task._id}
                  style={[styles.taskCard, task.isCompleted && styles.taskCardDone]}>
                  <View style={[styles.cardAccent, { backgroundColor: accent }]} />

                  {/* Completion checkbox */}
                  <Pressable
                    style={styles.checkArea}
                    onPress={() => toggleTask(task._id)}
                    hitSlop={6}>
                    <View style={[styles.checkbox, task.isCompleted && styles.checkboxDone]}>
                      {task.isCompleted ? (
                        <Icon ios="checkmark" android="check" size={14} color="#FFFFFF" />
                      ) : null}
                    </View>
                  </Pressable>

                  {/* Task details */}
                  <Pressable
                    style={styles.taskBody}
                    onPress={() => openEditTask(task)}>
                    <Text
                      style={[styles.taskTitle, task.isCompleted && styles.taskTitleDone]}
                      numberOfLines={2}>
                      {task.title}
                    </Text>
                    {task.description ? (
                      <Text style={styles.taskDesc} numberOfLines={2}>
                        {task.description}
                      </Text>
                    ) : null}
                    <View style={styles.badgeRow}>
                      <PriorityBadge priority={task.priority} />
                      <CategoryBadge category={task.category} />
                      {task.dueDate ? (
                        <Text style={[styles.dueDate, overdue && styles.dueDateOverdue]}>
                          {formatDueLabel(task.dueDate)}
                        </Text>
                      ) : null}
                    </View>
                  </Pressable>

                  {/* Actions */}
                  <View style={styles.actions}>
                    <Pressable
                      style={styles.actionBtn}
                      onPress={() => openEditTask(task)}
                      hitSlop={6}>
                      <Icon ios="pencil" android="edit" size={16} color={Colors.light.textSecondary} />
                    </Pressable>
                    <Pressable
                      style={styles.actionBtn}
                      onPress={() => confirmDelete(task)}
                      hitSlop={6}>
                      <Icon ios="trash" android="delete" size={16} color={Colors.light.danger} />
                    </Pressable>
                  </View>
                </View>
              );
            })}
          </View>
        )}
      </ScrollView>

      {/* Task Creation & Editing Modal */}
      <TaskFormModal
        visible={isModalOpen}
        task={editingTask}
        initialDate={selectedDateStr}
        onSave={handleSaveTask}
        onClose={() => {
          setIsModalOpen(false);
          setEditingTask(null);
        }}
      />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: { flex: 1, backgroundColor: Colors.light.background },
  flex: { flex: 1 },
  content: { padding: Spacing.three, paddingBottom: 110, gap: Spacing.three },

  controlBar: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginTop: -4,
  },
  viewToggleGroup: {
    flexDirection: 'row',
    backgroundColor: Colors.light.surface,
    borderRadius: Radii.full,
    padding: 3,
    borderWidth: 1,
    borderColor: Colors.light.border,
  },
  toggleBtn: {
    paddingHorizontal: 14,
    paddingVertical: 6,
    borderRadius: Radii.full,
  },
  toggleBtnActive: {
    backgroundColor: Colors.light.primary,
  },
  toggleBtnText: {
    fontSize: 12,
    fontWeight: '600',
    color: Colors.light.textSecondary,
  },
  toggleBtnTextActive: {
    color: '#FFFFFF',
    fontWeight: '700',
  },
  todayBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    backgroundColor: Colors.light.surface,
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: Radii.full,
    borderWidth: 1,
    borderColor: Colors.light.border,
  },
  todayBtnText: {
    fontSize: 12,
    fontWeight: '700',
    color: Colors.light.primary,
  },

  calendarCard: {
    padding: Spacing.three,
    borderRadius: Radii.xl,
  },
  navRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: Spacing.two,
  },
  navArrow: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: Colors.light.surface,
    alignItems: 'center',
    justifyContent: 'center',
  },
  navRangeText: {
    fontSize: 15,
    fontWeight: '700',
    color: Colors.light.text,
    letterSpacing: -0.2,
  },

  weekRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 4,
  },
  dayCol: {
    flex: 1,
    alignItems: 'center',
    paddingVertical: 8,
    borderRadius: Radii.md,
    marginHorizontal: 2,
  },
  dayColSelected: {
    backgroundColor: Colors.light.primary,
    ...Shadows.card,
  },
  dayColToday: {
    backgroundColor: 'rgba(59, 130, 246, 0.1)',
    borderWidth: 1,
    borderColor: Colors.light.primary,
  },
  weekdayLabel: {
    fontSize: 11,
    fontWeight: '600',
    color: Colors.light.textSecondary,
    marginBottom: 4,
  },
  weekdayLabelSelected: {
    color: '#FFFFFF',
    fontWeight: '700',
  },
  weekdayLabelToday: {
    color: Colors.light.primary,
    fontWeight: '700',
  },
  dayNumWrap: {
    width: 28,
    height: 28,
    borderRadius: 14,
    alignItems: 'center',
    justifyContent: 'center',
  },
  dayNumWrapSelected: {
    backgroundColor: 'transparent',
  },
  dayNum: {
    fontSize: 14,
    fontWeight: '700',
    color: Colors.light.text,
  },
  dayNumSelected: {
    color: '#FFFFFF',
  },
  dayNumToday: {
    color: Colors.light.primary,
  },
  dotContainer: {
    height: 6,
    marginTop: 4,
    justifyContent: 'center',
    alignItems: 'center',
  },
  dotPlaceholder: {
    height: 6,
    marginTop: 4,
  },
  taskDot: {
    width: 5,
    height: 5,
    borderRadius: 2.5,
  },
  taskDotDefault: {
    backgroundColor: Colors.light.primary,
  },
  taskDotSelected: {
    backgroundColor: '#FFFFFF',
  },

  weekdaysHeader: {
    flexDirection: 'row',
    justifyContent: 'space-around',
    marginBottom: 8,
  },
  monthWeekdayText: {
    width: '14.28%',
    textAlign: 'center',
    fontSize: 11,
    fontWeight: '600',
    color: Colors.light.textSecondary,
  },
  monthGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
  },
  monthCell: {
    width: '14.28%',
    aspectRatio: 1.1,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: Radii.sm,
    marginVertical: 2,
  },
  monthCellSelected: {
    backgroundColor: Colors.light.primary,
    borderRadius: Radii.md,
  },
  monthCellToday: {
    backgroundColor: 'rgba(59, 130, 246, 0.12)',
    borderRadius: Radii.md,
  },
  monthCellDayText: {
    fontSize: 13,
    fontWeight: '600',
    color: Colors.light.text,
  },
  monthCellOutsideText: {
    color: Colors.light.textMuted || '#94A3B8',
    opacity: 0.5,
  },
  monthCellDayTextSelected: {
    color: '#FFFFFF',
    fontWeight: '700',
  },
  monthCellDayTodayText: {
    color: Colors.light.primary,
    fontWeight: '700',
  },
  monthDot: {
    width: 4,
    height: 4,
    borderRadius: 2,
    marginTop: 3,
  },

  tasksHeaderRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginTop: Spacing.one,
  },
  tasksHeaderTitle: {
    fontSize: 17,
    fontWeight: '700',
    color: Colors.light.text,
    letterSpacing: -0.3,
  },
  tasksHeaderSubtitle: {
    fontSize: 12,
    color: Colors.light.textSecondary,
    marginTop: 2,
  },
  addTaskBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: Colors.light.primary,
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: Radii.full,
    ...Shadows.card,
  },
  addTaskBtnText: {
    fontSize: 12,
    fontWeight: '700',
    color: '#FFFFFF',
  },

  taskList: {
    gap: Spacing.two,
  },
  taskCard: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: Colors.light.surface,
    borderWidth: 1,
    borderColor: Colors.light.border,
    borderRadius: Radii.lg,
    padding: Spacing.three,
    overflow: 'hidden',
    ...Shadows.card,
  },
  taskCardDone: {
    opacity: 0.65,
  },
  cardAccent: {
    position: 'absolute',
    left: 0,
    top: 0,
    bottom: 0,
    width: 4,
  },
  checkArea: {
    paddingRight: Spacing.two,
  },
  checkbox: {
    width: 22,
    height: 22,
    borderRadius: 6,
    borderWidth: 2,
    borderColor: Colors.light.border,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: Colors.light.background,
  },
  checkboxDone: {
    backgroundColor: Colors.light.primary,
    borderColor: Colors.light.primary,
  },
  taskBody: {
    flex: 1,
    gap: 4,
  },
  taskTitle: {
    fontSize: 14,
    fontWeight: '600',
    color: Colors.light.text,
  },
  taskTitleDone: {
    textDecorationLine: 'line-through',
    color: Colors.light.textSecondary,
  },
  taskDesc: {
    fontSize: 12,
    color: Colors.light.textSecondary,
  },
  badgeRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    marginTop: 4,
  },
  dueDate: {
    fontSize: 11,
    color: Colors.light.textSecondary,
  },
  dueDateOverdue: {
    color: Colors.light.danger,
    fontWeight: '600',
  },
  actions: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    paddingLeft: Spacing.one,
  },
  actionBtn: {
    padding: 4,
  },

  emptyCard: {
    padding: Spacing.four,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: Radii.xl,
    gap: Spacing.two,
  },
  emptyIconWrap: {
    width: 60,
    height: 60,
    borderRadius: 30,
    backgroundColor: 'rgba(59, 130, 246, 0.1)',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 4,
  },
  emptyTitle: {
    fontSize: 16,
    fontWeight: '700',
    color: Colors.light.text,
  },
  emptyDesc: {
    fontSize: 13,
    color: Colors.light.textSecondary,
    textAlign: 'center',
    lineHeight: 18,
    paddingHorizontal: Spacing.two,
  },
  emptyAddBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: Colors.light.primary,
    paddingHorizontal: 18,
    paddingVertical: 10,
    borderRadius: Radii.full,
    marginTop: Spacing.two,
    ...Shadows.card,
  },
  emptyAddBtnText: {
    fontSize: 13,
    fontWeight: '700',
    color: '#FFFFFF',
  },
});
