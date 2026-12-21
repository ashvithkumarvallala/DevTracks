import { deleteRow, insertRow, selectAll, updateRow } from './base.js';
import { fromCategory, toRow } from './mappers.js';

export function createCategoryRepository(client) {
  return {
    async fetch(userId) {
      const rows = await selectAll(client, 'categories', userId);
      return rows.map(fromCategory).sort((a, b) => a.sortOrder - b.sortOrder || a.id.localeCompare(b.id));
    },
    create: async (userId, category) =>
      fromCategory(await insertRow(client, 'categories', { ...toRow(category), user_id: userId })),
    update: async (userId, id, changes) =>
      fromCategory(await updateRow(client, 'categories', userId, id, toRow(changes))),
    remove: (userId, id) => deleteRow(client, 'categories', userId, id),
  };
}
