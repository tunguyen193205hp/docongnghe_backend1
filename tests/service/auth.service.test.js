const { createAuthService } = require('../../src/services/auth.service');

// Repository giả lưu dữ liệu trong bộ nhớ, thay cho MySQL
function fakeRepo(users = []) {
  const state = { users: [...users], nextId: 100 };
  return {
    state,
    findByEmail: async (email) => state.users.find((u) => u.email === email) || null,
    findByEmailOrPhone: async (email, phone) =>
      state.users.find((u) => u.email === email || u.phone === phone) || null,
    findById: async (id) => state.users.find((u) => u.user_id === id) || null,
    create: async (u) => {
      const id = state.nextId++;
      state.users.push({
        user_id: id, role_id: u.roleId, email: u.email, phone: u.phone,
        password_hash: u.passwordHash, full_name: u.fullName, status: 'Hoạt động',
        failed_login_count: 0, locked_until: null,
      });
      return id;
    },
    updateLoginFailure: async (id, count, until) => {
      const u = state.users.find((x) => x.user_id === id);
      u.failed_login_count = count;
      u.locked_until = until;
    },
    resetLoginFailure: async (id) => {
      const u = state.users.find((x) => x.user_id === id);
      u.failed_login_count = 0;
      u.locked_until = null;
    },
  };
}

// Băm giả để test chạy nhanh: "hash:<mật khẩu>"
const hasher = {
  hash: async (pw) => `hash:${pw}`,
  compare: async (pw, h) => h === `hash:${pw}`,
};
const tokenLib = { sign: (payload) => `token-for-${payload.sub}` };
const cfg = {
  bcryptRounds: 4, maxFailedLogins: 5, lockMinutes: 15, customerRoleId: 1,
  jwt: { secret: 's', expiresIn: '1h' },
};

const validBody = { email: 'An@Gmail.com', phone: '0911111111', password: 'matkhau123', fullName: ' Nguyễn An ' };
const mk = (repo, now) => createAuthService({ userRepo: repo, hasher, tokenLib, cfg, now });

describe('register (US-01)', () => {
  test('TC-FR01-10 AC1: đăng ký hợp lệ tạo tài khoản khách hàng, mật khẩu được băm', async () => {
    const repo = fakeRepo();
    const result = await mk(repo).register(validBody);
    expect(result.email).toBe('an@gmail.com'); // chuẩn hóa chữ thường
    const saved = repo.state.users[0];
    expect(saved.role_id).toBe(1);
    expect(saved.password_hash).not.toBe('matkhau123'); // NFR-01
  });

  test('TC-FR01-11 AC2: email đã tồn tại -> 409', async () => {
    const repo = fakeRepo();
    const svc = mk(repo);
    await svc.register(validBody);
    await expect(svc.register({ ...validBody, phone: '0922222222' })).rejects.toMatchObject({ status: 409 });
  });

  test('TC-FR01-12: dữ liệu sai -> 400 và không ghi gì vào CSDL', async () => {
    const repo = fakeRepo();
    await expect(mk(repo).register({ email: 'x' })).rejects.toMatchObject({ status: 400 });
    expect(repo.state.users).toHaveLength(0);
  });
});

describe('login (US-09)', () => {
  const user = () => ({
    user_id: 1, role_id: 1, email: 'an@gmail.com', phone: '0911111111',
    password_hash: 'hash:matkhau123', full_name: 'An', status: 'Hoạt động',
    failed_login_count: 0, locked_until: null,
  });

  test('TC-FR09-01: đúng mật khẩu -> trả token', async () => {
    const r = await mk(fakeRepo([user()])).login({ email: 'AN@gmail.com', password: 'matkhau123' });
    expect(r.token).toBe('token-for-1');
    expect(r.user.roleId).toBe(1);
  });

  test('TC-FR09-02: sai mật khẩu -> 401 và tăng bộ đếm', async () => {
    const repo = fakeRepo([user()]);
    await expect(mk(repo).login({ email: 'an@gmail.com', password: 'sai' })).rejects.toMatchObject({ status: 401 });
    expect(repo.state.users[0].failed_login_count).toBe(1);
  });

  test('TC-FR09-03: email không tồn tại -> 401 cùng thông báo, không lộ tài khoản', async () => {
    await expect(mk(fakeRepo()).login({ email: 'khong@co.vn', password: 'x' })).rejects.toMatchObject({
      status: 401, code: 'INVALID_CREDENTIALS',
    });
  });

  test('TC-FR09-04: sai lần thứ 5 -> khóa tạm 15 phút (423)', async () => {
    const u = user();
    u.failed_login_count = 4;
    const repo = fakeRepo([u]);
    const now = new Date('2026-12-01T10:00:00');
    await expect(mk(repo, () => now).login({ email: 'an@gmail.com', password: 'sai' })).rejects.toMatchObject({ status: 423 });
    expect(repo.state.users[0].locked_until.getTime()).toBe(now.getTime() + 15 * 60 * 1000);
  });

  test('TC-FR09-05: đang bị khóa tạm thì đúng mật khẩu cũng không vào được; hết hạn khóa thì vào được', async () => {
    const u = user();
    u.locked_until = new Date('2026-12-01T10:10:00');
    const repo = fakeRepo([u]);
    await expect(
      mk(repo, () => new Date('2026-12-01T10:05:00')).login({ email: 'an@gmail.com', password: 'matkhau123' })
    ).rejects.toMatchObject({ status: 423 });
    const ok = await mk(repo, () => new Date('2026-12-01T10:11:00')).login({ email: 'an@gmail.com', password: 'matkhau123' });
    expect(ok.token).toBeDefined();
  });

  test('TC-FR20-01: tài khoản bị quản trị khóa -> 423', async () => {
    const u = user();
    u.status = 'Bị khóa';
    await expect(mk(fakeRepo([u])).login({ email: 'an@gmail.com', password: 'matkhau123' })).rejects.toMatchObject({ status: 423 });
  });

  test('TC-FR09-06: đăng nhập thành công xóa bộ đếm sai', async () => {
    const u = user();
    u.failed_login_count = 3;
    const repo = fakeRepo([u]);
    await mk(repo).login({ email: 'an@gmail.com', password: 'matkhau123' });
    expect(repo.state.users[0].failed_login_count).toBe(0);
  });
});
