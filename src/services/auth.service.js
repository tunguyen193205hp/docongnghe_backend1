const bcrypt = require('bcrypt');
const jwt = require('jsonwebtoken');
const config = require('../config');
const defaultUserRepo = require('../repositories/user.repository');
const AppError = require('../utils/AppError');
const { validateRegister } = require('../utils/validators');

// Nhận repository qua tham số để unit test thay bằng dữ liệu giả (không cần MySQL)
function createAuthService({
  userRepo = defaultUserRepo,
  hasher = bcrypt,
  tokenLib = jwt,
  cfg = config,
  now = () => new Date(),
} = {}) {
  // ---------- US-01: Đăng ký ----------
  async function register(body) {
    const errors = validateRegister(body);
    if (errors.length) {
      throw new AppError(400, 'VALIDATION_ERROR', 'Dữ liệu không hợp lệ', errors);
    }
    const email = body.email.trim().toLowerCase();
    const phone = body.phone.trim();

    const existed = await userRepo.findByEmailOrPhone(email, phone);
    if (existed) {
      throw new AppError(409, 'DUPLICATE_ACCOUNT', 'Email hoặc số điện thoại đã được đăng ký');
    }

    const passwordHash = await hasher.hash(body.password, cfg.bcryptRounds); // NFR-01
    const userId = await userRepo.create({
      roleId: cfg.customerRoleId,
      email,
      phone,
      passwordHash,
      fullName: body.fullName.trim(),
    });
    return { userId, email, phone, fullName: body.fullName.trim() };
  }

  // ---------- US-09: Đăng nhập ----------
  async function login({ email, password } = {}) {
    if (typeof email !== 'string' || typeof password !== 'string') {
      throw new AppError(400, 'VALIDATION_ERROR', 'Cần nhập email và mật khẩu');
    }
    const user = await userRepo.findByEmail(email.trim().toLowerCase());
    // Cùng một thông báo cho "không có tài khoản" và "sai mật khẩu" để không lộ email nào đã đăng ký
    if (!user) throw new AppError(401, 'INVALID_CREDENTIALS', 'Email hoặc mật khẩu không đúng');

    if (user.status === 'Bị khóa') {
      throw new AppError(423, 'ACCOUNT_LOCKED', 'Tài khoản đã bị khóa');
    }
    if (user.locked_until && new Date(user.locked_until) > now()) {
      throw new AppError(423, 'ACCOUNT_TEMP_LOCKED', 'Tài khoản tạm khóa do nhập sai nhiều lần, vui lòng thử lại sau');
    }

    const ok = await hasher.compare(password, user.password_hash);
    if (!ok) {
      const failed = user.failed_login_count + 1;
      if (failed >= cfg.maxFailedLogins) {
        const until = new Date(now().getTime() + cfg.lockMinutes * 60 * 1000);
        await userRepo.updateLoginFailure(user.user_id, 0, until);
        throw new AppError(423, 'ACCOUNT_TEMP_LOCKED', 'Nhập sai quá số lần cho phép, tài khoản tạm khóa');
      }
      await userRepo.updateLoginFailure(user.user_id, failed, null);
      throw new AppError(401, 'INVALID_CREDENTIALS', 'Email hoặc mật khẩu không đúng');
    }

    await userRepo.resetLoginFailure(user.user_id);
    const token = tokenLib.sign({ sub: user.user_id, roleId: user.role_id }, cfg.jwt.secret, {
      expiresIn: cfg.jwt.expiresIn,
    });
    return {
      token,
      user: { userId: user.user_id, fullName: user.full_name, email: user.email, roleId: user.role_id },
    };
  }

  async function me(userId) {
    const user = await userRepo.findById(userId);
    if (!user) throw new AppError(404, 'NOT_FOUND', 'Không tìm thấy người dùng');
    return {
      userId: user.user_id,
      roleId: user.role_id,
      email: user.email,
      phone: user.phone,
      fullName: user.full_name,
    };
  }

  return { register, login, me };
}

module.exports = { createAuthService, ...createAuthService() };
