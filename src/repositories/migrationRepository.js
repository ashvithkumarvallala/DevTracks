import { unwrap, DataError } from './base.js';

export function createMigrationRepository(client) {
  return {
    async fetchRecord(userId) {
      const { data, error } = await client.from('data_migrations').select('*').eq('user_id', userId).maybeSingle();
      if (error && ['42P01', 'PGRST205'].includes(error.code)) {
        throw new DataError('Database setup is incomplete: run supabase/05_data_migration.sql.', error.code);
      }
      return unwrap({ data, error });
    },
    // The server takes the identity from auth.uid(). expectedUserId only makes it refuse
    // if the signed-in account changed after the person gave consent.
    async importData(expectedUserId, payload) {
      return unwrap(
        await client.rpc('import_devtrack_data', { p_data: payload, p_expected_user_id: expectedUserId })
      );
    },
  };
}
