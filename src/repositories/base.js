// Shared helpers. Every query is filtered by user_id in addition to Row Level Security.
const PAGE_SIZE = 1000; // Supabase returns at most 1000 rows per request by default.

export class DataError extends Error {
  constructor(message, code) {
    super(message);
    this.code = code;
  }
}

export function unwrap({ data, error }) {
  if (error) throw new DataError(error.message, error.code);
  return data;
}

// Reads every row, page by page, so analytics and streaks are never silently truncated.
export async function selectAll(client, table, userId) {
  const rows = [];
  for (let from = 0; ; from += PAGE_SIZE) {
    const page = unwrap(
      await client.from(table).select('*').eq('user_id', userId)
        .order('id', { ascending: true }).range(from, from + PAGE_SIZE - 1)
    );
    rows.push(...page);
    if (page.length < PAGE_SIZE) return rows;
  }
}

export async function insertRow(client, table, row) {
  return unwrap(await client.from(table).insert(row).select().single());
}

export async function updateRow(client, table, userId, id, patch) {
  const rows = unwrap(
    await client.from(table).update(patch).eq('user_id', userId).eq('id', id).select()
  );
  if (!rows.length) throw new DataError('This item no longer exists.', 'NOT_FOUND');
  return rows[0];
}

// Deleting something that is already gone counts as success.
export async function deleteRow(client, table, userId, id) {
  unwrap(await client.from(table).delete().eq('user_id', userId).eq('id', id).select('id'));
}

// Completion: only stamp completed_at on an item that is still open, so a completion
// recorded earlier (for example on another device) keeps its original time.
export async function setCompletion(client, table, userId, id, completed, completedAt) {
  if (!completed) {
    return updateRow(client, table, userId, id, { completed: false, completed_at: null });
  }
  const rows = unwrap(
    await client.from(table).update({ completed: true, completed_at: completedAt })
      .eq('user_id', userId).eq('id', id).eq('completed', false).select()
  );
  if (rows.length) return rows[0];
  const existing = unwrap(
    await client.from(table).select('*').eq('user_id', userId).eq('id', id)
  );
  if (!existing.length) throw new DataError('This item no longer exists.', 'NOT_FOUND');
  return existing[0];
}
