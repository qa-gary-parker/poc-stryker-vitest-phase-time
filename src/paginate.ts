export interface Pagination {
  page: number;
  pages: number;
  from: number;
  to: number;
  hasPrev: boolean;
  hasNext: boolean;
}

export function paginate(total: number, pageSize: number, page: number): Pagination {
  if (!Number.isInteger(total) || total < 0) {
    throw new RangeError(`total must be a non-negative integer, got ${total}`);
  }
  if (!Number.isInteger(pageSize) || pageSize < 1) {
    throw new RangeError(`pageSize must be a positive integer, got ${pageSize}`);
  }
  const pages = Math.max(1, Math.ceil(total / pageSize));
  const p = Number.isNaN(page) ? 1 : Math.min(pages, Math.max(1, Math.floor(page)));
  const from = total === 0 ? 0 : (p - 1) * pageSize + 1;
  const to = total === 0 ? 0 : Math.min(total, p * pageSize);
  return { page: p, pages, from, to, hasPrev: p > 1, hasNext: p < pages };
}
