const jwt = require('jsonwebtoken');
const config = require('../config');
const AppError = require('../utils/AppError');

// Bắt buộc đăng nhập: đọc token ở header "Authorization: Bearer <token>"
function authenticate(req, res, next) {
  const header = req.headers.authorization || '';
  const [scheme, token] = header.split(' ');
  if (scheme !== 'Bearer' || !token) {
    return next(new AppError(401, 'UNAUTHORIZED', 'Cần đăng nhập'));
  }
  try {
    const payload = jwt.verify(token, config.jwt.secret);
    req.user = { id: payload.sub, roleId: payload.roleId }; // user_id lấy từ token, không từ tham số
    next();
  } catch (e) {
    next(new AppError(401, 'UNAUTHORIZED', 'Token không hợp lệ hoặc đã hết hạn'));
  }
}

// Giới hạn theo vai trò (roles.role_id): authorize(4) chỉ cho Quản lý, v.v.
function authorize(...allowedRoleIds) {
  return (req, res, next) => {
    if (!req.user || !allowedRoleIds.includes(req.user.roleId)) {
      return next(new AppError(403, 'FORBIDDEN', 'Không đủ quyền truy cập'));
    }
    next();
  };
}

module.exports = { authenticate, authorize };
