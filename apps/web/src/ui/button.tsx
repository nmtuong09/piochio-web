import type { VariantProps } from "class-variance-authority";
import Link from "next/link";
import type { ComponentProps } from "react";
import { buttonVariants } from "./button-variants";

type Look = VariantProps<typeof buttonVariants>;

export function Button({
  variant,
  size,
  wide,
  className,
  type = "button",
  ...props
}: ComponentProps<"button"> & Look) {
  return (
    <button type={type} className={buttonVariants({ variant, size, wide, className })} {...props} />
  );
}

export function LinkButton({
  variant,
  size,
  wide,
  className,
  ...props
}: ComponentProps<typeof Link> & Look) {
  return <Link className={buttonVariants({ variant, size, wide, className })} {...props} />;
}
