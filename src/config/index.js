require('dotenv').config();

module.exports = {
  port: Number(process.env.PORT) || 3000,
  db: {
    host: process.env.DB_HOST || '127.0.0.1',
    port: Number(process.env.DB_PORT) || 3306,
    user: process.env.DB_USER || 'root',
    password: process.env.DB_PASSWORD || '',
    database: process.env.DB_NAME || 'DoCongNghe',
  },
  jwt: {
    secret: process.env.JWT_SECRET || 'dev-secret-chi-dung-khi-phat-trien',
    expiresIn: process.env.JWT_EXPIRES_IN || '1h',
  },
  bcryptRounds: 10,
  maxFailedLogins: 5, // khóa tạm sau 5 lần sai (US-09)
  lockMinutes: 15,
  customerRoleId: 1, // roles.role_id của "Khách hàng"
};
