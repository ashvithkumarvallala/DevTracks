// Imported legacy records may have no createdAt (none is invented for them), so their
// original array position (importOrder) keeps them in the order the person had.
const time = (item) => (item.createdAt ? new Date(item.createdAt).getTime() : -8.64e15);
const position = (item) => item.importOrder ?? 0;

export const oldestFirst = (a, b) =>
  time(a) - time(b) || position(a) - position(b) || a.id.localeCompare(b.id);

export const newestFirst = (a, b) =>
  time(b) - time(a) || position(a) - position(b) || a.id.localeCompare(b.id);
