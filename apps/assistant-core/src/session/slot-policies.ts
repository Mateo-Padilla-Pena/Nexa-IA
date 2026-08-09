/** Conversational slot policies layered on top of Zod tool schemas. */

export interface SlotPolicy {
  toolName: string;
  /** Slots to collect before executing in conversational mode. */
  askableSlots: string[];
  /** Human prompts per slot (Spanish). */
  prompts: Record<string, string>;
  labels: Record<string, string>;
}

const POLICIES: Record<string, SlotPolicy> = {
  'tasks.create': {
    toolName: 'tasks.create',
    askableSlots: ['title', 'dueAt'],
    prompts: {
      title: 'Claro. Como quieres llamarla?',
      dueAt: 'Para cuando la quieres?',
    },
    labels: {
      title: 'titulo',
      dueAt: 'fecha',
    },
  },
  'reminders.create': {
    toolName: 'reminders.create',
    askableSlots: ['title', 'remindAt'],
    prompts: {
      title: 'Perfecto. Como se llama el recordatorio?',
      remindAt: 'Para cuando te lo recuerdo?',
    },
    labels: {
      title: 'titulo',
      remindAt: 'fecha',
    },
  },
};

export function getSlotPolicy(toolName: string): SlotPolicy | undefined {
  return POLICIES[toolName];
}

export function isSlottableTool(toolName: string): boolean {
  return toolName in POLICIES;
}

export function humanToolLabel(toolName: string): string {
  switch (toolName) {
    case 'tasks.create':
      return 'Creando tarea';
    case 'tasks.list':
      return 'Consultando tareas';
    case 'tasks.update':
      return 'Actualizando tarea';
    case 'tasks.delete':
      return 'Eliminando tarea';
    case 'reminders.create':
      return 'Creando recordatorio';
    case 'reminders.list':
      return 'Consultando recordatorios';
    case 'reminders.update':
      return 'Actualizando recordatorio';
    case 'reminders.delete':
      return 'Eliminando recordatorio';
    default:
      return `Ejecutando ${toolName}`;
  }
}
