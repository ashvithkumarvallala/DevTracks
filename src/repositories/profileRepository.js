import { unwrap } from './base.js';
import { fromProfile } from './mappers.js';

export function createProfileRepository(client) {
  return {
    async fetch(userId) {
      let row = unwrap(await client.from('profiles').select('*').eq('user_id', userId).maybeSingle());
      // The signup trigger normally creates this row; create it if it is missing.
      if (!row) row = unwrap(await client.from('profiles').insert({ user_id: userId }).select().single());
      return fromProfile(row);
    },
    async update(userId, patch) {
      unwrap(await client.from('profiles').update(patch).eq('user_id', userId).select().single());
    },
  };
}
