<template>
  <section class="page">
    <header class="page__header">
      <div>
        <h2>Tareas</h2>
        <p>Todo lo que Nexa crea y gestiona vía la API.</p>
      </div>
      <button class="btn btn--ghost" type="button" @click="refresh">
        Actualizar
      </button>
    </header>

    <form class="create" @submit.prevent="onCreate">
      <input
        v-model="title"
        type="text"
        placeholder="Nueva tarea…"
        required
        aria-label="Título de la tarea"
      />
      <button class="btn btn--primary" type="submit" :disabled="!title.trim()">
        Añadir
      </button>
    </form>

    <div class="filters" role="tablist" aria-label="Filtrar tareas">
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
    <div v-if="loading" class="muted">Cargando tareas…</div>
    <div v-else-if="tasks.length === 0" class="empty-card">
      No hay tareas todavía. Crea una aquí o pídeselo a Nexa en el chat.
    </div>
    <ul v-else class="list">
      <li v-for="task in tasks" :key="task.id" class="card">
        <div class="card__main">
          <h3>{{ task.title }}</h3>
          <p v-if="task.description">{{ task.description }}</p>
          <div class="meta">
            <span class="badge" :data-status="task.status">{{
              statusLabel(task.status)
            }}</span>
            <span v-if="task.dueAt">Vence {{ formatDate(task.dueAt) }}</span>
          </div>
        </div>
        <div class="card__actions">
          <button
            v-if="task.status !== 'DONE'"
            class="btn btn--ghost"
            type="button"
            @click="setStatus(task.id, 'DONE')"
          >
            Completar
          </button>
          <button
            v-if="task.status === 'PENDING'"
            class="btn btn--ghost"
            type="button"
            @click="setStatus(task.id, 'CANCELLED')"
          >
            Cancelar
          </button>
          <button
            class="btn btn--danger"
            type="button"
            @click="remove(task.id)"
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
import { TaskStatus } from '../api/apiClient';
import { useTasks } from '../composables/useTasks';

const { tasks, loading, error, filter, refresh, create, setStatus, remove } =
  useTasks();

const title = ref('');

const filterOptions: Array<{ value: TaskStatus | 'ALL'; label: string }> = [
  { value: 'ALL', label: 'Todas' },
  { value: 'PENDING', label: 'Pendientes' },
  { value: 'DONE', label: 'Hechas' },
  { value: 'CANCELLED', label: 'Canceladas' },
];

async function onCreate() {
  const value = title.value.trim();
  if (!value) return;
  await create(value);
  title.value = '';
}

function setFilter(value: TaskStatus | 'ALL') {
  filter.value = value;
  void refresh();
}

function statusLabel(status: TaskStatus) {
  if (status === 'DONE') return 'Hecha';
  if (status === 'CANCELLED') return 'Cancelada';
  return 'Pendiente';
}

function formatDate(value: string) {
  return new Date(value).toLocaleString('es-ES', {
    dateStyle: 'medium',
    timeStyle: 'short',
  });
}
</script>
