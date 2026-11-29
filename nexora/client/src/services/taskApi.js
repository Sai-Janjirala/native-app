import AsyncStorage from '@react-native-async-storage/async-storage';

const TASKS_KEY = 'nexora_local_tasks';

const INITIAL_TASKS = [
  {
    _id: 'task_demo_1',
    title: 'Complete Project Architecture Overview',
    description: 'Review system design, offline storage models, and API interfaces.',
    priority: 'high',
    category: 'work',
    dueDate: new Date(Date.now() + 24 * 60 * 60 * 1000).toISOString(),
    isCompleted: false,
    completedAt: null,
    createdAt: new Date().toISOString(),
  },
  {
    _id: 'task_demo_2',
    title: 'Prepare Mobile UI Components',
    description: 'Review floating navigation tabs and high-contrast theme styling.',
    priority: 'medium',
    category: 'study',
    dueDate: new Date(Date.now() + 2 * 24 * 60 * 60 * 1000).toISOString(),
    isCompleted: false,
    completedAt: null,
    createdAt: new Date(Date.now() - 3600000).toISOString(),
  },
  {
    _id: 'task_demo_3',
    title: 'Workout & Stretch Session',
    description: 'Evening 30-minute cardio and mobility routine.',
    priority: 'low',
    category: 'personal',
    dueDate: new Date().toISOString(),
    isCompleted: true,
    completedAt: new Date().toISOString(),
    createdAt: new Date(Date.now() - 7200000).toISOString(),
  },
];

async function getStoredTasks() {
  try {
    const raw = await AsyncStorage.getItem(TASKS_KEY);
    if (!raw) {
      await AsyncStorage.setItem(TASKS_KEY, JSON.stringify(INITIAL_TASKS));
      return [...INITIAL_TASKS];
    }
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [...INITIAL_TASKS];
  } catch {
    return [...INITIAL_TASKS];
  }
}

async function saveStoredTasks(tasks) {
  try {
    await AsyncStorage.setItem(TASKS_KEY, JSON.stringify(tasks));
  } catch {
    // Ignore storage write errors in demo
  }
}

export const taskApi = {
  getAll: async () => {
    const tasks = await getStoredTasks();
    return { tasks };
  },

  getDashboard: async () => {
    const tasks = await getStoredTasks();
    const now = new Date();
    const todayStr = now.toISOString().slice(0, 10);

    const total = tasks.length;
    const completed = tasks.filter((t) => t.isCompleted).length;
    const pending = total - completed;
    const completionRate = total > 0 ? Math.round((completed / total) * 100) : 0;

    const todayTasks = tasks.filter((t) => {
      if (!t.dueDate) return false;
      return t.dueDate.slice(0, 10) === todayStr;
    }).length;

    const overdue = tasks.filter((t) => {
      if (t.isCompleted || !t.dueDate) return false;
      return new Date(t.dueDate) < now && t.dueDate.slice(0, 10) !== todayStr;
    }).length;

    return {
      total,
      completed,
      pending,
      completionRate,
      todayTasks,
      overdue,
    };
  },

  getAnalytics: async () => {
    const tasks = await getStoredTasks();
    const now = new Date();

    const weekly = [];
    for (let i = 6; i >= 0; i--) {
      const d = new Date(now.getFullYear(), now.getMonth(), now.getDate() - i);
      const dayStr = d.toISOString().slice(0, 10);
      const label = d.toLocaleDateString('en-US', { weekday: 'short', month: 'short', day: 'numeric' });

      const created = tasks.filter((t) => (t.createdAt || '').slice(0, 10) === dayStr).length;
      const done = tasks.filter((t) => t.isCompleted && (t.completedAt || '').slice(0, 10) === dayStr).length;
      weekly.push({ label, created, completed: done });
    }

    const priorityCounts = { high: { total: 0, completed: 0 }, medium: { total: 0, completed: 0 }, low: { total: 0, completed: 0 } };
    const categoryCounts = { work: { total: 0, completed: 0 }, study: { total: 0, completed: 0 }, personal: { total: 0, completed: 0 } };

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
  },

  create: async (_token, payload) => {
    const tasks = await getStoredTasks();
    const newTask = {
      _id: `task_${Date.now()}_${Math.random().toString(36).substr(2, 6)}`,
      title: payload.title || 'Untitled Task',
      description: payload.description || '',
      priority: payload.priority || 'medium',
      category: payload.category || 'personal',
      dueDate: payload.dueDate || null,
      isCompleted: false,
      completedAt: null,
      createdAt: new Date().toISOString(),
    };
    const updated = [newTask, ...tasks];
    await saveStoredTasks(updated);
    return { task: newTask };
  },

  update: async (_token, id, payload) => {
    const tasks = await getStoredTasks();
    let updatedTask = null;
    const updated = tasks.map((t) => {
      if (t._id === id) {
        updatedTask = {
          ...t,
          ...payload,
          updatedAt: new Date().toISOString(),
        };
        return updatedTask;
      }
      return t;
    });
    await saveStoredTasks(updated);
    return { task: updatedTask || { _id: id, ...payload } };
  },

  toggle: async (_token, id) => {
    const tasks = await getStoredTasks();
    let toggled = null;
    const updated = tasks.map((t) => {
      if (t._id === id) {
        const nextCompleted = !t.isCompleted;
        toggled = {
          ...t,
          isCompleted: nextCompleted,
          completedAt: nextCompleted ? new Date().toISOString() : null,
          updatedAt: new Date().toISOString(),
        };
        return toggled;
      }
      return t;
    });
    await saveStoredTasks(updated);
    return { task: toggled || { _id: id, isCompleted: true } };
  },

  remove: async (_token, id) => {
    const tasks = await getStoredTasks();
    const filtered = tasks.filter((t) => t._id !== id);
    await saveStoredTasks(filtered);
    return { success: true };
  },
};
