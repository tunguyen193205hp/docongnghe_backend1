const { createProductService } = require('../../src/services/product.service');

const row = (o = {}) => ({
  product_id: 1, name: 'iPhone 15', brand: 'Apple', price: '19800000', stock: 25,
  description: 'mô tả', category_name: 'Điện thoại', ...o,
});

describe('product service (US-02)', () => {
  test('TC-FR02-10: list trả dữ liệu đổi kiểu và thông tin phân trang', async () => {
    const repo = { search: async () => ({ rows: [row(), row({ product_id: 2, stock: 0 })], total: 25 }) };
    const r = await createProductService({ productRepo: repo }).list({ limit: '10' });
    expect(r.data[0].price).toBe(19800000); // DECIMAL dạng chuỗi -> số
    expect(r.data[0].inStock).toBe(true);
    expect(r.data[1].inStock).toBe(false); // hết hàng
    expect(r.meta).toEqual({ page: 1, limit: 10, total: 25, totalPages: 3 });
  });

  test('TC-FR02-11: tham số sai -> 400, không gọi repository', async () => {
    let called = false;
    const repo = { search: async () => { called = true; return { rows: [], total: 0 }; } };
    await expect(createProductService({ productRepo: repo }).list({ page: '0' })).rejects.toMatchObject({ status: 400 });
    expect(called).toBe(false);
  });

  test('TC-FR02-12: không có sản phẩm -> 404; mã không hợp lệ -> 400', async () => {
    const svc = createProductService({ productRepo: { findById: async () => null } });
    await expect(svc.getById('999')).rejects.toMatchObject({ status: 404 });
    await expect(svc.getById('abc')).rejects.toMatchObject({ status: 400 });
  });
});
