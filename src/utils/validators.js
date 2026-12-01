// Hàm thuần: không đụng CSDL nên test được ngay

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const PHONE_RE = /^0\d{9}$/; // số điện thoại Việt Nam 10 số

function isEmail(v) {
  return typeof v === 'string' && EMAIL_RE.test(v.trim());
}

function isPhone(v) {
  return typeof v === 'string' && PHONE_RE.test(v.trim());
}

// Trả về danh sách lỗi; mảng rỗng nghĩa là hợp lệ
function validateRegister(body = {}) {
  const errors = [];
  if (!isEmail(body.email)) errors.push('Email không hợp lệ');
  if (!isPhone(body.phone)) errors.push('Số điện thoại phải gồm 10 chữ số, bắt đầu bằng 0');
  if (typeof body.password !== 'string' || body.password.length < 8) {
    errors.push('Mật khẩu tối thiểu 8 ký tự');
  }
  if (typeof body.fullName !== 'string' || body.fullName.trim().length < 2) {
    errors.push('Họ tên không được để trống');
  }
  return errors;
}

module.exports = { isEmail, isPhone, validateRegister };
