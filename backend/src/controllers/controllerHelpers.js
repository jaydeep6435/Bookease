export const paginationFromQuery = (query) => {
  const page = Number(query.page || 1);
  const limit = Number(query.limit || 20);

  return {
    page,
    limit,
    skip: (page - 1) * limit,
  };
};

export const paginationData = (page, limit, totalItems) => ({
  page,
  limit,
  totalItems,
  totalPages: Math.ceil(totalItems / limit),
});

export const escapeRegex = (value) =>
  value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

export const serialize = (document) =>
  document && typeof document.toJSON === 'function'
    ? document.toJSON()
    : document;
