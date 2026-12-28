export const SAMPLE_PREFIX = "[Mẫu] ";

/** Tài khoản giáo viên giả, dùng khi đăng nhập thử. */
export const SAMPLE_TEACHERS = [
  {
    id: "00000000-0000-7000-8000-000000000001",
    name: `${SAMPLE_PREFIX}cô Hạnh`,
    email: "co.hanh@example.com",
  },
  {
    id: "00000000-0000-7000-8000-000000000002",
    name: `${SAMPLE_PREFIX}thầy Minh`,
    email: "thay.minh@example.com",
  },
] as const;
