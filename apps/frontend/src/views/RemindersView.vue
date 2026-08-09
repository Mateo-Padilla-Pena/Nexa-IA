<template>
  <section class="page">
    <header class="page__header">
      <div>
        <h2>Recordatorios</h2>
        <p>Visualiza y administra lo creado por el asistente.</p>
      </div>
      <button class="btn btn--ghost" type="button" @click="refresh">
        Actualizar
      </button>
    </header>

    <form class="create create--stacked" @submit.prevent="onCreate">
      <input
        v-model="title"
        type="text"
        placeholder="Nuevo recordatorio…"
        required
        aria-label="Título del recordatorio"
      />
      <input
        v-model="remindAt"
        type="datetime-local"
        required
        aria-label="Fecha y hora"
      />
      <button
        class="btn btn--primary"
        type="submit"
        :disabled="!title.trim() || !remindAt"
      >
        Añadir
      </button>
    </form>

    <div class="filters" role="tablist" aria-label="Filtrar recordatorios">
      <button
        v-for="option in filterOptions"
        :key="option.value"
        type="button"
        class="chip"
        :class="{ 'chip--active': filter === option.value }"
        @click="setFilter(option.value)"
      >
        {{ option.label }}
      </button>
    </div>

    <p v-if="error" class="error" role="alert">{{ error }}</p>
    <div v-if="loading" class="muted">Cargando recordatorios…</div>
    <div v-else-if="reminders.length === 0" class="empty-card">
      No hay recordatorios. Crea uno aquí o desde el chat.
    </div>
    <ul v-else class="list">
      <li v-for="item in reminders" :key="item.id" class="card">
        <div class="card__main">
          <h3>{{ item.title }}</h3>
          <p v-if="item.notes">{{ item.notes }}</p>
          <div class="meta">
            <span class="badge" :data-status="item.status">{{
              statusLabel(item.status)
            }}</span>
            <span>{{ formatDate(item.remindAt) }}</span>
          </div>
        </div>
        <div class="card__actions">
          <button
            v-if="item.status === 'PENDING'"
            class="btn btn--ghost"
            type="button"
            @click="setStatus(item.id, 'SENT')"
          >
            Marcar enviado
          </button>
          <button
            v-if="item.status === 'PENDING'"
            class="btn btn--ghost"
            type="button"
            @click="setStatus(item.id, 'CANCELLED')"
          >
            Cancelar
          </button>
          <button
            class="btn btn--danger"
            type="button"
            @click="remove(item.id)"
          >
            Eliminar
          </button>
        </div>
      </li>
    </ul>
  </section>
</template>

<script setup lang="ts">
import { ref } from 'vue';
import { ReminderStatus } from '../api/apiClient';
import { useReminders } from '../composables/useReminders';

const {
  reminders,
  loading,
  error,
  filter,
  refresh,
  create,
  setStatus,
  remove,
} = useReminders();

const title = ref('');
const remindAt = ref('');

const filterOptions: Array<{ value: ReminderStatus | 'ALL'; label: string }> = [
  { value: 'ALL', label: 'Todos' },
  { value: 'PENDING', label: 'Pendientes' },
  { value: 'SENT', label: 'Enviados' },
  { value: 'CANCELLED', label: 'Cancelados' },
];

async function onCreate() {
  if (!title.value.trim() || !remindAt.value) return;
  const iso = new Date(remindAt.value).toISOString();
  await create(title.value.trim(), iso);
  title.value = '';
  remindAt.value = '';
}

function setFilter(value: ReminderStatus | 'ALL') {
  filter.value = value;
  void refresh();
}

function statusLabel(status: ReminderStatus) {
  if (status === 'SENT') return 'Enviado';
  if (status === 'CANCELLED') return 'Cancelado';
  return 'Pendiente';
}

function formatDate(value: string) {
  return new Date(value).toLocaleString('es-ES', {
    dateStyle: 'medium',
    timeStyle: 'short',
  });
}
</script>

<style scoped>
.create--stacked {
  display: grid;
  grid-template-columns: 1.4fr 1fr auto;
}

@media (max-width: 720px) {
  .create--stacked {
    grid-template-columns: 1fr;
  }
}
</style>
