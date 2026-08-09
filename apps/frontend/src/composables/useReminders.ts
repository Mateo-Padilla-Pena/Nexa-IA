import { onMounted, ref } from 'vue';
import { api, Reminder, ReminderStatus } from '../api/apiClient';

export function useReminders() {
  const reminders = ref<Reminder[]>([]);
  const loading = ref(false);
  const error = ref<string | null>(null);
  const filter = ref<ReminderStatus | 'ALL'>('ALL');

  async function refresh() {
    loading.value = true;
    error.value = null;
    try {
      reminders.value = await api.listReminders(
        filter.value === 'ALL' ? undefined : filter.value,
      );
    } catch (err) {
      error.value =
        err instanceof Error
          ? err.message
          : 'No se pudieron cargar los recordatorios';
    } finally {
      loading.value = false;
    }
  }

  async function create(title: string, remindAt: string, notes?: string) {
    await api.createReminder({ title, remindAt, notes });
    await refresh();
  }

  async function setStatus(id: string, status: ReminderStatus) {
    await api.updateReminder(id, { status });
    await refresh();
  }

  async function remove(id: string) {
    await api.deleteReminder(id);
    await refresh();
  }

  onMounted(() => {
    void refresh();
  });

  return {
    reminders,
    loading,
    error,
    filter,
    refresh,
    create,
    setStatus,
    remove,
  };
}
