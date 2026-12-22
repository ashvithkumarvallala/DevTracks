import { deleteRow, selectAll, unwrap, updateRow } from './base.js';
import { fromNotification, toRow } from './mappers.js';
import { newestFirst } from './sorting.js';

export function createNotificationRepository(client) {
  return {
    fetch: async (userId) =>
      (await selectAll(client, 'notifications', userId)).map(fromNotification).sort(newestFirst),

    // Inserts only reminders whose (user_id, dedupe_key) does not yet exist.
    async createMany(userId, items) {
      if (!Array.isArray(items) || items.length === 0) return [];
      const rows = items.map((item) => ({ ...toRow(item), user_id: userId }));
      const inserted = unwrap(
        await client
          .from('notifications')
          .upsert(rows, { onConflict: 'user_id,dedupe_key', ignoreDuplicates: true })
          .select()
      );
      return (inserted || []).map(fromNotification).sort(newestFirst);
    },

    markRead: async (userId, id, readAt) =>
      fromNotification(
        await updateRow(client, 'notifications', userId, id, {
          is_read: true,
          read_at: readAt,
        })
      ),

    async markAllRead(userId, readAt) {
      unwrap(
        await client
          .from('notifications')
          .update({ is_read: true, read_at: readAt })
          .eq('user_id', userId)
          .eq('is_read', false)
      );
    },

    remove: (userId, id) => deleteRow(client, 'notifications', userId, id),

    async clearAll(userId) {
      unwrap(await client.from('notifications').delete().eq('user_id', userId));
    },
  };
}
