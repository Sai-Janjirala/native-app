import AsyncStorage from '@react-native-async-storage/async-storage';
import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';

import { clearTaskReminder, syncTaskReminder } from '@/services/notifications';
import { toDateInput } from '@/utils/dates';

const TASKS_STORAGE_KEY = 'nexora_local_tasks';

function createInitialTasks() {
  const now = new Date();
  const todayStr = toDateInput(now);

  const tomorrow = new Date(now);
  tomorrow.setDate(tomorrow.getDate() + 1);
  const tomorrowStr = toDateInput(tomorrow);

  const dayAfter = new Date(now);
  dayAfter.setDate(dayAfter.getDate() + 2);
  const dayAfterStr = toDateInput(dayAfter);

  const yesterday = new Date(now);
  yesterday.setDate(yesterday.getDate() - 1);
  const yesterdayStr = toDateInput(yesterday);

  return [
    {
      _id: 'task_demo_1',
      title: 'Complete Project Architecture Overview',
      description: 'Review system design, offline storage models, and API interfaces.',
      priority: 'high',
      category: 'work',
      dueDate: `${todayStr}T17:00:00.000Z`,
      isCompleted: false,
      completedAt: null,
      createdAt: new Date(now.getTime() - 7200000).toISOString(),
    },
    {
      _id: 'task_demo_2',
      title: 'Review Mobile UI & Glassy Styling',
      description: 'Check floating navigation tabs, contrast palettes, and modal ergonomics.',
      priority: 'high',
      category: 'work',
      dueDate: `${todayStr}T19:30:00.000Z`,
      isCompleted: true,
      completedAt: new Date(now.getTime() - 1800000).toISOString(),
      createdAt: new Date(now.getTime() - 14400000).toISOString(),
    },
    {
      _id: 'task_demo_3',
      title: 'Design System & Component Guidelines',
      description: 'Refine theme constants, typography scales, and button elevation.',
      priority: 'medium',
      category: 'study',
      dueDate: `${tomorrowStr}T15:00:00.000Z`,
      isCompleted: false,
      completedAt: null,
      createdAt: new Date(now.getTime() - 21600000).toISOString(),
    },
    {
      _id: 'task_demo_4',
      title: 'Evening Cardio & Mobility Routine',
      description: '30 minutes stretching and light cardio workout.',
      priority: 'low',
      category: 'personal',
      dueDate: `${tomorrowStr}T20:00:00.000Z`,
      isCompleted: false,
      completedAt: null,
      createdAt: new Date(now.getTime() - 28800000).toISOString(),
    },
    {
      _id: 'task_demo_5',
      title: 'Deep Dive: Offline-First Architecture',
      description: 'Study reactive storage caches and seamless offline synchronization.',
      priority: 'high',
      category: 'study',
      dueDate: `${dayAfterStr}T14:00:00.000Z`,
      isCompleted: false,
      completedAt: null,
      createdAt: new Date(now.getTime() - 36000000).toISOString(),
    },
    {
      _id: 'task_demo_6',
      title: 'Setup Local Storage & SQLite Fallback',
      description: 'Ensured 100% offline data integrity for mobile users.',
      priority: 'medium',
      category: 'work',
      dueDate: `${yesterdayStr}T18:00:00.000Z`,
      isCompleted: true,
      completedAt: `${yesterdayStr}T17:45:00.000Z`,
      createdAt: new Date(now.getTime() - 86400000).toISOString(),
    },
  ];
}

const TaskContext = createContext(null);

export function TaskProvider({ children }) {
  const [tasks, setTasks] = useState([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState('');

  // Load tasks on mount
  useEffect(() => {
    let active = true;

    async function initializeTasks() {
      try {
        const raw = await AsyncStorage.getItem(TASKS_STORAGE_KEY);
        if (!active) return;
        if (raw) {
          const parsed = JSON.parse(raw);
          if (Array.isArray(parsed) && parsed.length > 0) {
            setTasks(parsed);
            setError('');
            return;
          }
        }
        // First launch or empty storage -> populate initial realistic tasks
        const initial = createInitialTasks();
        await AsyncStorage.setItem(TASKS_STORAGE_KEY, JSON.stringify(initial));
        if (active) {
          setTasks(initial);
          setError('');
        }
      } catch (err) {
        if (active) {
          setError(err?.message || 'Could not load tasks.');
        }
      } finally {
        if (active) {
          setLoading(false);
        }
      }
    }

    initializeTasks();
    return () => {
      active = false;
    };
  }, []);

  const refreshTasks = useCallback(async () => {
    setRefreshing(true);
    try {
      const raw = await AsyncStorage.getItem(TASKS_STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (Array.isArray(parsed)) {
          setTasks(parsed);
          setError('');
        }
      }
    } catch (err) {
      setError(err?.message || 'Could not refresh tasks.');
    } finally {
      setRefreshing(false);
    }
  }, []);

  // Persist helper
  const persistTasks = useCallback(async (nextTasks) => {
    try {
      await AsyncStorage.setItem(TASKS_STORAGE_KEY, JSON.stringify(nextTasks));
    } catch {
      // Ignore write errors in demo
    }
  }, []);

  // Actions
  const createTask = useCallback(
    async (payload) => {
      const newTask = {
        _id: `task_${Date.now()}_${Math.random().toString(36).substring(2, 7)}`,
        title: payload.title?.trim() || 'Untitled Task',
        description: payload.description?.trim() || '',
        priority: payload.priority || 'medium',
        category: payload.category || 'personal',
        dueDate: payload.dueDate || null,
        isCompleted: false,
        completedAt: null,
        createdAt: new Date().toISOString(),
      };

      setTasks((prev) => {
        const updated = [newTask, ...prev];
        persistTasks(updated);
        return updated;
      });

      await syncTaskReminder(newTask).catch(() => {});
      return newTask;
    },
    [persistTasks]
  );

  const updateTask = useCallback(
    async (id, payload) => {
      let updatedTask = null;
      setTasks((prev) => {
        const updated = prev.map((t) => {
          if (t._id === id) {
            updatedTask = {
              ...t,
              ...payload,
              title: payload.title !== undefined ? payload.title.trim() : t.title,
              description: payload.description !== undefined ? payload.description.trim() : t.description,
              updatedAt: new Date().toISOString(),
            };
            return updatedTask;
          }
          return t;
        });
        persistTasks(updated);
        return updated;
      });

      if (updatedTask) {
        await syncTaskReminder(updatedTask).catch(() => {});
      }
      return updatedTask;
    },
    [persistTasks]
  );

  const toggleTask = useCallback(
    async (id) => {
      let toggledTask = null;
      setTasks((prev) => {
        const updated = prev.map((t) => {
          if (t._id === id) {
            const nextCompleted = !t.isCompleted;
            toggledTask = {
              ...t,
              isCompleted: nextCompleted,
              completedAt: nextCompleted ? new Date().toISOString() : null,
              updatedAt: new Date().toISOString(),
            };
            return toggledTask;
          }
          return t;
        });
        persistTasks(updated);
        return updated;
      });

      if (toggledTask) {
        await syncTaskReminder(toggledTask).catch(() => {});
      }
      return toggledTask;
    },
    [persistTasks]
  );

  const deleteTask = useCallback(
    async (id) => {
      setTasks((prev) => {
        const updated = prev.filter((t) => t._id !== id);
        persistTasks(updated);
        return updated;
      });
      await clearTaskReminder(id).catch(() => {});
      return true;
    },
    [persistTasks]
  );

  // Derived dynamic stats (guarded against 0/0 NaN)
  const stats = useMemo(() => {
    const total = tasks.length;
    const completed = tasks.filter((t) => t.isCompleted).length;
    const pending = total - completed;
    const completionRate = total > 0 ? Math.round((completed / total) * 100) : 0;

    const todayStr = toDateInput(new Date());
    const now = new Date();

    const todayTasks = tasks.filter((t) => {
      if (!t.dueDate) return false;
      return toDateInput(t.dueDate) === todayStr;
    }).length;

    const overdue = tasks.filter((t) => {
      if (t.isCompleted || !t.dueDate) return false;
      const due = new Date(t.dueDate);
      return due < now && toDateInput(t.dueDate) !== todayStr;
    }).length;

    return {
      total,
      completed,
      pending,
      completionRate,
      todayTasks,
      overdue,
    };
  }, [tasks]);

  // Derived dynamic analytics (guarded against 0/0 NaN)
  const analytics = useMemo(() => {
    const now = new Date();

    const weekly = [];
    for (let i = 6; i >= 0; i--) {
      const d = new Date(now.getFullYear(), now.getMonth(), now.getDate() - i);
      const dayStr = toDateInput(d);
      const label = d.toLocaleDateString('en-US', { weekday: 'short', month: 'short', day: 'numeric' });

      const created = tasks.filter((t) => toDateInput(t.createdAt) === dayStr).length;
      const completed = tasks.filter((t) => t.isCompleted && toDateInput(t.completedAt) === dayStr).length;
      weekly.push({ label, created, completed });
    }

    const priorityCounts = {
      high: { total: 0, completed: 0 },
      medium: { total: 0, completed: 0 },
      low: { total: 0, completed: 0 },
    };

    const categoryCounts = {
      work: { total: 0, completed: 0 },
      study: { total: 0, completed: 0 },
      personal: { total: 0, completed: 0 },
    };

    tasks.forEach((t) => {
      const p = priorityCounts[t.priority] || priorityCounts.medium;
      p.total += 1;
      if (t.isCompleted) p.completed += 1;

      const c = categoryCounts[t.category] || categoryCounts.personal;
      c.total += 1;
      if (t.isCompleted) c.completed += 1;
    });

    const byPriority = [
      { label: 'High', total: priorityCounts.high.total, completed: priorityCounts.high.completed },
      { label: 'Medium', total: priorityCounts.medium.total, completed: priorityCounts.medium.completed },
      { label: 'Low', total: priorityCounts.low.total, completed: priorityCounts.low.completed },
    ];

    const byCategory = [
      { label: 'Work', total: categoryCounts.work.total, completed: categoryCounts.work.completed },
      { label: 'Study', total: categoryCounts.study.total, completed: categoryCounts.study.completed },
      { label: 'Personal', total: categoryCounts.personal.total, completed: categoryCounts.personal.completed },
    ];

    const recentCompleted = tasks
      .filter((t) => t.isCompleted)
      .sort((a, b) => new Date(b.completedAt || 0) - new Date(a.completedAt || 0))
      .slice(0, 10);

    return {
      weekly,
      byPriority,
      byCategory,
      recentCompleted,
    };
  }, [tasks]);

  const value = useMemo(
    () => ({
      tasks,
      stats,
      analytics,
      loading,
      refreshing,
      error,
      refreshTasks,
      createTask,
      updateTask,
      toggleTask,
      deleteTask,
    }),
    [tasks, stats, analytics, loading, refreshing, error, refreshTasks, createTask, updateTask, toggleTask, deleteTask]
  );

  return <TaskContext.Provider value={value}>{children}</TaskContext.Provider>;
}

export function useTaskContext() {
  const ctx = useContext(TaskContext);
  if (!ctx) {
    throw new Error('useTaskContext must be used within a TaskProvider');
  }
  return ctx;
}
