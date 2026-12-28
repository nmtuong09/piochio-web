"use client";

/** Trình soạn nội dung bài (Tiptap). Chỉ khu của nhóm nạp. */
import { type Editor, EditorContent, type JSONContent, useEditor } from "@tiptap/react";
import StarterKit from "@tiptap/starter-kit";
import { showToast } from "@/ui/toast";

const COMMANDS: { label: string; text: string; run: (editor: Editor) => void }[] = [
  {
    label: "Tiêu đề",
    text: "H2",
    run: (e) => e.chain().focus().toggleHeading({ level: 2 }).run(),
  },
  { label: "Đậm", text: "B", run: (e) => e.chain().focus().toggleBold().run() },
  { label: "Nghiêng", text: "I", run: (e) => e.chain().focus().toggleItalic().run() },
  { label: "Danh sách", text: "•", run: (e) => e.chain().focus().toggleBulletList().run() },
  { label: "Danh sách số", text: "1.", run: (e) => e.chain().focus().toggleOrderedList().run() },
];
const NOT_YET = ["Link", "Ảnh", "YouTube", "Trích dẫn"];

export function BodyEditor({
  content,
  onChange,
}: {
  content: Record<string, unknown>;
  onChange: (content: Record<string, unknown>) => void;
}) {
  const editor = useEditor({
    immediatelyRender: false,
    extensions: [StarterKit.configure({ heading: { levels: [2] }, link: false })],
    content: content as JSONContent,
    onUpdate: ({ editor }) => onChange(editor.getJSON() as Record<string, unknown>),
    editorProps: {
      attributes: {
        class: "soan",
        role: "textbox",
        "aria-multiline": "true",
        "aria-label": "Nội dung bài",
      },
    },
  });
  return (
    <div className="o">
      <span className="nhan">Nội dung</span>
      <div className="congcu" role="toolbar" aria-label="Định dạng">
        {COMMANDS.map((command) => (
          <button
            key={command.label}
            type="button"
            aria-label={`${command.text} (${command.label})`}
            onClick={() => editor && command.run(editor)}
          >
            {command.text}
          </button>
        ))}
        {NOT_YET.map((label) => (
          <button key={label} type="button" onClick={() => showToast("Bản mẫu chưa nhận file")}>
            {label}
          </button>
        ))}
      </div>
      <EditorContent editor={editor} />
    </div>
  );
}
