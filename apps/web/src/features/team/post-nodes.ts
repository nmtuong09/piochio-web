/** Hai thẻ riêng của trình soạn: ảnh đã tải lên và video YouTube. Chỉ lưu mã, không lưu địa chỉ. */
import { Node } from "@tiptap/react";

export const PostImage = Node.create({
  name: "image",
  group: "block",
  atom: true,
  addAttributes: () => ({
    fileId: {
      default: null,
      parseHTML: (element) => element.getAttribute("data-file"),
      renderHTML: ({ fileId }) => ({ "data-file": fileId, src: `/api/files/${fileId}` }),
    },
  }),
  // Chỉ nhận lại ảnh của mình: ảnh dán từ trang khác bị bỏ.
  parseHTML: () => [{ tag: "img[data-file]" }],
  renderHTML: ({ HTMLAttributes }) => ["img", { ...HTMLAttributes, alt: "Ảnh trong bài" }],
});

export const PostVideo = Node.create({
  name: "youtube",
  group: "block",
  atom: true,
  addAttributes: () => ({
    videoId: {
      default: null,
      parseHTML: (element) => element.getAttribute("data-video"),
      renderHTML: ({ videoId }) => ({ "data-video": videoId }),
    },
  }),
  parseHTML: () => [{ tag: "p[data-video]" }],
  renderHTML: ({ HTMLAttributes }) => [
    "p",
    { ...HTMLAttributes, class: "khung-video" },
    `Video YouTube: ${HTMLAttributes["data-video"]}`,
  ],
});
