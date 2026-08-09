import { onMounted, ref } from 'vue';
import { api, Task, TaskStatus } from '../api/apiClient';

export function useTasks() {
  const tasks = ref<Task[]>([]);
  const loading = ref(false);
  const error = ref<string | null>(null);
  const filter = ref<TaskStatus | 'ALL'>('ALL');

  async function refresh() {
    loading.value = true;
    error.value = null;
    try {
      tasks.value = await api.listTasks(
        filter.value === 'ALL' ? undefined : filter.value,
      );
    } catch (err) {
      error.value =
        err instanceof Error ? err.message : 'No se pudieron cargar las tareas';
    } finally {
      loading.value = false;
    }
  }

  async function create(title: string, description?: string) {
    await api.createTask({ title, description });
    await refresh();
  }

  async function setStatus(id: string, status: TaskStatus) {
    await api.updateTask(id, { status });
    await refresh();
  }

  async function remove(id: string) {
    await api.deleteTask(id);
    await refresh();
  }

  onMounted(() => {
    void refresh();
  });

  return {
    tasks,
    loading,
    error,
    filter,
    refresh,
    create,
    setStatus,
    remove,
  };
}
