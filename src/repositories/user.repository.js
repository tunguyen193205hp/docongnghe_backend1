const pool = require('../config/db');

const COLUMNS =
  'user_id, role_id, email, phone, password_hash, full_name, status, failed_login_count, locked_until';

async function findByEmail(email) {
  const [rows] = await pool.query(`SELECT ${COLUMNS} FROM users WHERE email = ?`, [email]);
  return rows[0] || null;
}

async function findByEmailOrPhone(email, phone) {
  const [rows] = await pool.query(
    `SELECT user_id, email, phone FROM users WHERE email = ? OR phone = ?`,
    [email, phone]
  );
  return rows[0] || null;
}

async function findById(userId) {
  const [rows] = await pool.query(
    'SELECT user_id, role_id, email, phone, full_name, status FROM users WHERE user_id = ?',
    [userId]
  );
  return rows[0] || null;
}

async function create({ roleId, email, phone, passwordHash, fullName }) {
  const [result] = await pool.query(
    `INSERT INTO users (role_id, email, phone, password_hash, full_name)
     VALUES (?, ?, ?, ?, ?)`,
    [roleId, email, phone, passwordHash, fullName]
  );
  return result.insertId;
}

async function updateLoginFailure(userId, failedCount, lockedUntil) {
  await pool.query(
    'UPDATE users SET failed_login_count = ?, locked_until = ? WHERE user_id = ?',
    [failedCount, lockedUntil, userId]
  );
}

async function resetLoginFailure(userId) {
  await pool.query(
    'UPDATE users SET failed_login_count = 0, locked_until = NULL WHERE user_id = ?',
    [userId]
  );
}

module.exports = {
  findByEmail,
  findByEmailOrPhone,
  findById,
  create,
  updateLoginFailure,
  resetLoginFailure,
};
