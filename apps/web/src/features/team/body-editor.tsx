"use client";

/** Trình soạn nội dung bài (Tiptap). Chỉ khu của nhóm nạp. */
import { isPostHref, youtubeId } from "@piochio/contracts";
import { type Editor, EditorContent, type JSONContent, useEditor } from "@tiptap/react";
import StarterKit from "@tiptap/starter-kit";
import { useRef, useState } from "react";
import { Button } from "@/ui/button";
import { Dialog } from "@/ui/dialog";
import { showToast } from "@/ui/toast";
import { uploadFile } from "./item-api";
import { PostImage, PostVideo } from "./post-nodes";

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

const ASKS = {
  link: { title: "Chèn link", label: "Link bắt đầu bằng https://" },
  youtube: { title: "Chèn video", label: "Link video YouTube" },
};

/** Chèn khối kèm một đoạn trống phía sau: không thì khối vừa chèn đang được chọn, chèn tiếp sẽ đè. */
const insertBlock = (editor: Editor, type: string, attrs: Record<string, string>) =>
  editor
    .chain()
    .focus()
    .insertContent([{ type, attrs }, { type: "paragraph" }])
    .run();

function insertLink(editor: Editor, href: string) {
  const link = { type: "link", attrs: { href } };
  if (editor.state.selection.empty) {
    editor
      .chain()
      .focus()
      .insertContent({ type: "text", text: href, marks: [link] })
      .run();
  } else editor.chain().focus().setLink({ href }).run();
}

export function BodyEditor({
  content,
  onChange,
  missing,
}: {
  content: Record<string, unknown>;
  onChange: (content: Record<string, unknown>) => void;
  missing: boolean;
}) {
  const editor = useEditor({
    immediatelyRender: false,
    extensions: [
      StarterKit.configure({
        heading: { levels: [2] },
        link: { openOnClick: false, autolink: false, isAllowedUri: (url) => isPostHref(url) },
        code: false,
        codeBlock: false,
        strike: false,
        underline: false,
        horizontalRule: false,
      }),
      PostImage,
      PostVideo,
    ],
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
  const [asking, setAsking] = useState<keyof typeof ASKS | null>(null);
  const [value, setValue] = useState("");
  const picker = useRef<HTMLInputElement>(null);

  const ask = (kind: keyof typeof ASKS) => {
    setValue("");
    setAsking(kind);
  };
  const apply = () => {
    if (!editor || !asking) return;
    const text = value.trim();
    if (asking === "link") {
      if (!isPostHref(text)) return showToast("Link phải bắt đầu bằng https://");
      insertLink(editor, text);
    } else {
      const videoId = youtubeId(text);
      if (!videoId) return showToast("Chỉ nhận link video YouTube.");
      insertBlock(editor, "youtube", { videoId });
    }
    setAsking(null);
  };
  const addImage = async (file: File | undefined) => {
    if (!file || !editor) return;
    const sent = await uploadFile(file, "image");
    if (!sent.ok) return showToast(sent.message);
    insertBlock(editor, "image", { fileId: sent.value.id });
  };

  const tools = [
    { label: "Link", run: () => ask("link") },
    { label: "Ảnh", run: () => picker.current?.click() },
    { label: "YouTube", run: () => ask("youtube") },
    { label: "Trích dẫn", run: () => editor?.chain().focus().toggleBlockquote().run() },
  ];
  return (
    <div className={missing ? "o sai" : "o"} data-field="body">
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
        {tools.map((tool) => (
          <button key={tool.label} type="button" onClick={tool.run}>
            {tool.label}
          </button>
        ))}
      </div>
      <EditorContent editor={editor} />
      <input
        ref={picker}
        type="file"
        accept="image/jpeg,image/png,image/webp"
        aria-label="Ảnh trong bài"
        tabIndex={-1}
        className="sr-only"
        onChange={(event) => {
          addImage(event.target.files?.[0]);
          event.target.value = "";
        }}
      />
      <Dialog
        open={asking !== null}
        onClose={() => setAsking(null)}
        title={ASKS[asking ?? "link"].title}
      >
        <label className="o" style={{ margin: "12px 0 0" }}>
          <span className="nhan">{ASKS[asking ?? "link"].label}</span>
          <input
            type="url"
            value={value}
            onChange={(event) => setValue(event.target.value)}
            // Hộp nằm trong biểu mẫu bài: Enter không được gửi cả biểu mẫu.
            onKeyDown={(event) => {
              if (event.key !== "Enter") return;
              event.preventDefault();
              apply();
            }}
          />
        </label>
        <div className="hang">
          <Button onClick={apply}>Chèn</Button>
          <Button variant="text" onClick={() => setAsking(null)}>
            Đóng
          </Button>
        </div>
      </Dialog>
    </div>
  );
}
