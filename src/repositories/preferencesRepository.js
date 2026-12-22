import { unwrap } from './base.js';
import { fromUserPreferences } from './mappers.js';

export function createPreferencesRepository(client) {
  return {
    async fetch(userId) {
      const row = unwrap(
        await client
          .from('user_preferences')
          .select('*')
          .eq('user_id', userId)
          .maybeSingle()
      );
      return fromUserPreferences(row);
    },

    async save(userId, { dashboardConfig, notificationPrefs }) {
      const patch = { user_id: userId };
      if (dashboardConfig !== undefined) patch.dashboard_config = dashboardConfig;
      if (notificationPrefs !== undefined) patch.notification_prefs = notificationPrefs;
      const saved = unwrap(
        await client
          .from('user_preferences')
          .upsert(patch, { onConflict: 'user_id' })
          .select()
          .single()
      );
      return fromUserPreferences(saved);
    },
  };
}
