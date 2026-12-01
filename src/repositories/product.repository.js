const pool = require('../config/db');

// Hàm thuần: dựng câu SQL và tham số từ bộ lọc đã chuẩn hóa. Luôn dùng tham số ? (chống SQL injection)
function buildSearchQuery(f) {
  const where = ["p.status = 'ACTIVE'"]; // chỉ hiện sản phẩm đang bán
  const params = [];

  if (f.q) {
    where.push('(p.name LIKE ? OR p.brand LIKE ?)');
    params.push(`%${f.q}%`, `%${f.q}%`);
  }
  if (f.brand) {
    where.push('p.brand = ?');
    params.push(f.brand);
  }
  if (f.categoryId) {
    where.push('p.category_id = ?');
    params.push(f.categoryId);
  }
  if (f.minPrice !== undefined) {
    where.push('p.price >= ?');
    params.push(f.minPrice);
  }
  if (f.maxPrice !== undefined) {
    where.push('p.price <= ?');
    params.push(f.maxPrice);
  }

  const whereSql = where.join(' AND ');
  const offset = (f.page - 1) * f.limit;

  return {
    listSql: `SELECT p.product_id, p.name, p.brand, p.price, p.stock, p.description,
                     c.name AS category_name
              FROM products p
              JOIN categories c ON c.category_id = p.category_id
              WHERE ${whereSql}
              ORDER BY p.created_at DESC, p.product_id DESC
              LIMIT ? OFFSET ?`,
    listParams: [...params, f.limit, offset],
    countSql: `SELECT COUNT(*) AS total FROM products p WHERE ${whereSql}`,
    countParams: params,
  };
}

async function search(filters) {
  const q = buildSearchQuery(filters);
  const [rows] = await pool.query(q.listSql, q.listParams);
  const [[{ total }]] = await pool.query(q.countSql, q.countParams);
  return { rows, total };
}

async function findById(productId) {
  const [rows] = await pool.query(
    `SELECT p.product_id, p.name, p.brand, p.price, p.stock, p.description,
            c.name AS category_name
     FROM products p
     JOIN categories c ON c.category_id = p.category_id
     WHERE p.product_id = ? AND p.status = 'ACTIVE'`,
    [productId]
  );
  return rows[0] || null;
}

module.exports = { buildSearchQuery, search, findById };
