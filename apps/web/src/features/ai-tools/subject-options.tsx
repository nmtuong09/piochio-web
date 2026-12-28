import { SUBJECTS } from "@piochio/contracts";

/** Sáu môn của cấp THCS, như bản mẫu. */
const TOOL_SUBJECTS = ["toan", "van", "anh", "khtn", "sudia", "tin"] as const;
export const TOOL_GRADES = { "6": "6", "7": "7", "8": "8", "9": "9" };

export function SubjectOptions() {
  return (
    <>
      <option value="">Chọn môn</option>
      {TOOL_SUBJECTS.map((code) => (
        <option key={code} value={code}>
          {SUBJECTS[code]}
        </option>
      ))}
    </>
  );
}

export const PRIVACY_HINT =
  "Đừng nhập tên hay thông tin học sinh. Mọi ô đã điền sẽ gửi cho hãng AI khi thầy cô bấm soạn.";
