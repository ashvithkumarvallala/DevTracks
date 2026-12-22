import { deleteRow, insertRow, selectAll, updateRow } from './base.js';
import { fromGoal, toRow } from './mappers.js';
import { newestFirst } from './sorting.js';

export function createGoalRepository(client) {
  return {
    fetch: async (userId) => (await selectAll(client, 'goals', userId)).map(fromGoal).sort(newestFirst),
    create: async (userId, goal) =>
      fromGoal(await insertRow(client, 'goals', { ...toRow(goal), user_id: userId })),
    update: async (userId, id, changes) =>
      fromGoal(await updateRow(client, 'goals', userId, id, toRow(changes))),
    remove: (userId, id) => deleteRow(client, 'goals', userId, id),
  };
}
