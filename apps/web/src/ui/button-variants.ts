import { cva } from "class-variance-authority";

/** Nút theo tên lớp của bản mẫu (styles/mau). `text` là nút trông như liên kết. */
export const buttonVariants = cva("", {
  variants: {
    variant: {
      primary: "nut",
      outline: "nut vien",
      yellow: "nut vang",
      danger: "nut doi",
      text: "lien",
    },
    size: { normal: "", large: "to" },
    wide: { true: "rong", false: "" },
  },
  defaultVariants: { variant: "primary", size: "normal", wide: false },
});
