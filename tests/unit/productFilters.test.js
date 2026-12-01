const { parseProductFilters } = require('../../src/utils/productFilters');
const { buildSearchQuery } = require('../../src/repositories/product.repository');

describe('parseProductFilters', () => {
  test('TC-FR02-01: mặc định trang 1, 12 sản phẩm', () => {
    const f = parseProductFilters({});
    expect(f.page).toBe(1);
    expect(f.limit).toBe(12);
  });

  test('TC-FR02-02: limit vượt 50 bị cắt về 50', () => {
    expect(parseProductFilters({ limit: '500' }).limit).toBe(50);
  });

  test('TC-FR02-03: số không hợp lệ bị từ chối (400)', () => {
    expect(() => parseProductFilters({ page: 'abc' })).toThrow('không hợp lệ');
    expect(() => parseProductFilters({ minPrice: '-5' })).toThrow();
  });

  test('TC-FR02-04: minPrice lớn hơn maxPrice bị từ chối', () => {
    expect(() => parseProductFilters({ minPrice: '10', maxPrice: '5' })).toThrow('minPrice');
  });
});

describe('buildSearchQuery', () => {
  test('TC-FR02-05: luôn chỉ lấy sản phẩm ACTIVE và dùng tham số ?', () => {
    const q = buildSearchQuery(parseProductFilters({}));
    expect(q.listSql).toContain("p.status = 'ACTIVE'");
    expect(q.listParams).toEqual([12, 0]);
  });

  test('TC-FR02-06: kết hợp từ khóa, hãng, khoảng giá, phân trang', () => {
    const q = buildSearchQuery(
      parseProductFilters({ q: 'iphone', brand: 'Apple', minPrice: '1000000', maxPrice: '30000000', page: '2', limit: '5' })
    );
    expect(q.listParams).toEqual(['%iphone%', '%iphone%', 'Apple', 1000000, 30000000, 5, 5]);
    expect(q.countParams).toEqual(['%iphone%', '%iphone%', 'Apple', 1000000, 30000000]);
  });

  test('TC-FR02-07: chuỗi SQL injection chỉ đi vào tham số, không nối vào câu SQL', () => {
    const evil = "'; DROP TABLE users; --";
    const q = buildSearchQuery(parseProductFilters({ q: evil }));
    expect(q.listSql).not.toContain('DROP');
    expect(q.listParams[0]).toBe(`%${evil}%`);
  });
});
