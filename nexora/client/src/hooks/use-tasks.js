import { useTaskContext } from '@/context/TaskContext';

export function useTasks() {
  const context = useTaskContext();
  return {
    ...context,
    fetchTasks: context.refreshTasks,
  };
}
