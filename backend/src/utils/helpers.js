export function slugify(text) {
  return String(text || '')
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9\s-]/g, '')
    .replace(/\s+/g, '-')
    .replace(/-+/g, '-')
    .replace(/^-|-$/g, '');
}

export function parsePagination(query = {}) {
  const page = Math.max(1, Number.parseInt(query.page, 10) || 1);
  const limit = Math.min(100, Math.max(1, Number.parseInt(query.limit, 10) || 20));
  const from = (page - 1) * limit;
  const to = from + limit - 1;
  return { page, limit, from, to };
}

export function normalizeDbError(err, fallbackMessage = 'Database operation failed') {
  if (!err) return null;
  if (err.code === '23505') {
    return new Error(`Duplicate value violates a unique constraint: ${err.details || err.message}`);
  }
  if (err.code === '23503') {
    return new Error('Operation blocked because this record is referenced by other data.');
  }
  if (err.code === '23514') {
    return new Error(`Constraint check failed: ${err.message}`);
  }
  return new Error(err.message || fallbackMessage);
}
