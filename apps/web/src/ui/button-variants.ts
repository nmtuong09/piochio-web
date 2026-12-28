import { cva } from "class-variance-authority";

/* Đủ cho khung chung. Bộ trạng thái đầy đủ của Button làm ở G1.1. */
export const buttonVariants = cva(
  "inline-flex min-h-11 items-center justify-center rounded-full px-6 py-2 text-center font-display text-lg font-bold leading-snug no-underline",
  {
    variants: {
      variant: {
        primary:
          "bg-action text-white shadow-[0_4px_0_var(--color-action-dark)] hover:bg-action-dark active:translate-y-0.5",
        outline:
          "bg-white text-action shadow-[inset_0_0_0_2px_var(--color-action)] hover:bg-action-tint",
      },
    },
    defaultVariants: { variant: "primary" },
  },
);
