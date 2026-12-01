const defaultProductRepo = require('../repositories/product.repository');
const AppError = require('../utils/AppError');
const { parseProductFilters } = require('../utils/productFilters');

// DECIMAL từ MySQL về dạng chuỗi, đổi sang số để API trả đúng kiểu
function toDto(row) {
  return {
    productId: row.product_id,
    name: row.name,
    brand: row.brand,
    price: Number(row.price),
    stock: row.stock,
    inStock: row.stock > 0, // hiển thị "hết hàng" ở chi tiết sản phẩm
    description: row.description,
    category: row.category_name,
  };
}

function createProductService({ productRepo = defaultProductRepo } = {}) {
  // ---------- US-02: Tìm kiếm, lọc, phân trang ----------
  async function list(query) {
    const filters = parseProductFilters(query);
    const { rows, total } = await productRepo.search(filters);
    return {
      data: rows.map(toDto),
      meta: {
        page: filters.page,
        limit: filters.limit,
        total,
        totalPages: Math.ceil(total / filters.limit),
      },
    };
  }

  async function getById(id) {
    const n = Number(id);
    if (!Number.isInteger(n) || n <= 0) {
      throw new AppError(400, 'VALIDATION_ERROR', 'Mã sản phẩm không hợp lệ');
    }
    const row = await productRepo.findById(n);
    if (!row) throw new AppError(404, 'NOT_FOUND', 'Không tìm thấy sản phẩm');
    return toDto(row);
  }

  return { list, getById };
}

module.exports = { createProductService, ...createProductService() };
