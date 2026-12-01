const { isEmail, isPhone, validateRegister } = require('../../src/utils/validators');

describe('validators', () => {
  test('TC-FR01-01: email hợp lệ và không hợp lệ', () => {
    expect(isEmail('an.nguyen@gmail.com')).toBe(true);
    expect(isEmail('an.nguyen@')).toBe(false);
    expect(isEmail('')).toBe(false);
    expect(isEmail(undefined)).toBe(false);
  });

  test('TC-FR01-02: số điện thoại 10 số bắt đầu bằng 0', () => {
    expect(isPhone('0901000001')).toBe(true);
    expect(isPhone('901000001')).toBe(false);
    expect(isPhone('09010000011')).toBe(false);
  });

  test('TC-FR01-03: dữ liệu đăng ký hợp lệ không có lỗi', () => {
    const body = { email: 'a@b.vn', phone: '0912345678', password: 'matkhau123', fullName: 'Nguyễn Văn A' };
    expect(validateRegister(body)).toEqual([]);
  });

  test('TC-FR01-04: mật khẩu ngắn và thiếu họ tên bị báo lỗi', () => {
    const errors = validateRegister({ email: 'a@b.vn', phone: '0912345678', password: '123', fullName: '' });
    expect(errors).toHaveLength(2);
  });

  test('TC-FR01-05: body rỗng trả đủ 4 lỗi', () => {
    expect(validateRegister({})).toHaveLength(4);
  });
});
