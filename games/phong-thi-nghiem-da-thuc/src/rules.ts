// Diện tích hai mô hình ghép hình, hàm thuần.

/** Hình vuông cạnh a cắt đi góc vuông cạnh b, ghép lại thành chữ nhật (a − b) × (a + b). */
export const difference = (a: number, b: number) => ({
  left: a * a - b * b,
  width: a + b,
  height: a - b,
});

/** Hình vuông cạnh a + b tách thành a², b² và hai chữ nhật ab. */
export const square = (a: number, b: number) => ({
  whole: (a + b) ** 2,
  a2: a * a,
  b2: b * b,
  ab: a * b,
});
