import { deleteRow, insertRow, selectAll, setCompletion, updateRow } from './base.js';
import { fromTask, toRow } from './mappers.js';
import { newestFirst } from './sorting.js';

export function createTaskRepository(client) {
  return {
    fetch: async (userId) => (await selectAll(client, 'tasks', userId)).map(fromTask).sort(newestFirst),
    create: async (userId, task) =>
      fromTask(await insertRow(client, 'tasks', { ...toRow(task), user_id: userId })),
    update: async (userId, id, changes) =>
      fromTask(await updateRow(client, 'tasks', userId, id, toRow(changes))),
    setCompleted: async (userId, id, completed, completedAt) =>
      fromTask(await setCompletion(client, 'tasks', userId, id, completed, completedAt)),
    remove: (userId, id) => deleteRow(client, 'tasks', userId, id),
  };
}
