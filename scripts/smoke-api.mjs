/**
 * Offline smoke: verifies tools hit the API correctly (no LLM required).
 */
const API = process.env.API_BASE_URL || 'http://localhost:3010';

async function req(method, path, body) {
  const res = await fetch(`${API}${path}`, {
    method,
    headers: body ? { 'Content-Type': 'application/json' } : undefined,
    body: body ? JSON.stringify(body) : undefined,
  });
  const text = await res.text();
  if (!res.ok) throw new Error(`${method} ${path} -> ${res.status} ${text}`);
  return text ? JSON.parse(text) : null;
}

async function main() {
  const task = await req('POST', '/tasks', { title: 'Smoke tool task' });
  console.log('tasks.create ok', task.id);

  const tasks = await req('GET', '/tasks');
  console.log('tasks.list ok', tasks.length);

  const updated = await req('PATCH', `/tasks/${task.id}`, { status: 'DONE' });
  console.log('tasks.update ok', updated.status);

  const reminder = await req('POST', '/reminders', {
    title: 'Smoke reminder',
    remindAt: '2026-08-02T15:00:00.000Z',
  });
  console.log('reminders.create ok', reminder.id);

  const reminders = await req('GET', '/reminders');
  console.log('reminders.list ok', reminders.length);

  await req('DELETE', `/reminders/${reminder.id}`);
  console.log('reminders.delete ok');

  await req('DELETE', `/tasks/${task.id}`);
  console.log('reminders/tasks delete ok');

  console.log('SMOKE_OK');
}

main().catch((err) => {
  console.error('SMOKE_FAIL', err);
  process.exit(1);
});
