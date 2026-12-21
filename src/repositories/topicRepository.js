import { deleteRow, insertRow, selectAll, setCompletion, updateRow } from './base.js';
import { fromTopic, toRow } from './mappers.js';
import { oldestFirst } from './sorting.js';

export function createTopicRepository(client) {
  return {
    fetch: async (userId) => (await selectAll(client, 'topics', userId)).map(fromTopic).sort(oldestFirst),
    create: async (userId, topic) =>
      fromTopic(await insertRow(client, 'topics', { ...toRow(topic), user_id: userId })),
    update: async (userId, id, changes) =>
      fromTopic(await updateRow(client, 'topics', userId, id, toRow(changes))),
    setCompleted: async (userId, id, completed, completedAt) =>
      fromTopic(await setCompletion(client, 'topics', userId, id, completed, completedAt)),
    remove: (userId, id) => deleteRow(client, 'topics', userId, id),
  };
}
