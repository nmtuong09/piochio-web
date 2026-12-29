// Phản xạ ánh sáng, hàm thuần. Góc tính bằng độ, đo từ phương thẳng đứng.

/** Gương nghiêng `tilt` độ thì tia phản xạ lệch thêm hai lần độ nghiêng. */
export const outAngle = (incidence: number, tilt = 0) => incidence + 2 * tilt;

/** 0 trúng sao, 1 đi cao hơn (sát pháp tuyến hơn), 2 đi thấp hơn. */
export const aim = (incidence: number, star: number) =>
  incidence === star ? 0 : incidence < star ? 1 : 2;

/** Độ nghiêng của ba chỗ trên mặt nhám. */
export const tilts = (rough: number) => [rough, -rough, rough / 2];

export const vector = (degrees: number, length: number): [number, number, number] => {
  const radians = (degrees * Math.PI) / 180;
  return [Math.sin(radians) * length, Math.cos(radians) * length, 0];
};
