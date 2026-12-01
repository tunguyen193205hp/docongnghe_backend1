const AppError = require('./AppError');

const DEFAULT_LIMIT = 12;
const MAX_LIMIT = 50;

function toPositiveInt(value, fallback) {
  if (value === undefined || value === '') return fallback;
  const n = Number(value);
  return Number.isInteger(n) && n > 0 ? n : NaN;
}

function toNonNegative(value) {
  if (value === undefined || value === '') return undefined;
  const n = Number(value);
  return Number.isFinite(n) && n >= 0 ? n : NaN;
}

// Chuẩn hóa tham số ?q=&brand=&categoryId=&minPrice=&maxPrice=&page=&limit=
// Hàm thuần: nhận query, trả bộ lọc sạch hoặc ném AppError 400
function parseProductFilters(query = {}) {
  const page = toPositiveInt(query.page, 1);
  let limit = toPositiveInt(query.limit, DEFAULT_LIMIT);
  const categoryId = query.categoryId === undefined ? undefined : toPositiveInt(query.categoryId, undefined);
  const minPrice = toNonNegative(query.minPrice);
  const maxPrice = toNonNegative(query.maxPrice);

  if ([page, limit, categoryId, minPrice, maxPrice].some((v) => Number.isNaN(v))) {
    throw new AppError(400, 'VALIDATION_ERROR', 'Tham số lọc hoặc phân trang không hợp lệ');
  }
  if (minPrice !== undefined && maxPrice !== undefined && minPrice > maxPrice) {
    throw new AppError(400, 'VALIDATION_ERROR', 'minPrice không được lớn hơn maxPrice');
  }
  if (limit > MAX_LIMIT) limit = MAX_LIMIT;

  const q = typeof query.q === 'string' ? query.q.trim() : '';
  const brand = typeof query.brand === 'string' ? query.brand.trim() : '';

  return {
    q: q || undefined,
    brand: brand || undefined,
    categoryId,
    minPrice,
    maxPrice,
    page,
    limit,
  };
}

module.exports = { parseProductFilters, DEFAULT_LIMIT, MAX_LIMIT };
