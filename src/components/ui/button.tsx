import Link from "next/link";
import type { ComponentProps } from "react";
import { cn } from "@/lib/utils";

type Variant = "primary" | "lime" | "outline" | "ghost" | "danger" | "dark";
type Size = "sm" | "md" | "lg";

const base =
  "inline-flex items-center justify-center gap-2 font-semibold transition-[background-color,color,box-shadow,transform] duration-150 active:scale-[0.98] disabled:cursor-not-allowed disabled:opacity-50 whitespace-nowrap";

const variants: Record<Variant, string> = {
  primary: "bg-primary text-ivory shadow-sm hover:bg-primary-strong",
  lime: "bg-lime text-ink hover:brightness-95",
  outline: "border border-line-strong bg-surface text-fg hover:bg-fg/5",
  ghost: "text-accent hover:bg-fg/5",
  danger: "bg-danger-fill text-white hover:brightness-95",
  dark: "bg-ink text-ivory hover:opacity-90",
};

const sizes: Record<Size, string> = {
  sm: "h-9 px-3.5 text-[13px] rounded-full",
  md: "h-11 px-5 text-[14px] rounded-full",
  lg: "h-12 px-6 text-[15px] rounded-full",
};

export function buttonStyles(options?: { variant?: Variant; size?: Size; className?: string }) {
  return cn(
    base,
    variants[options?.variant ?? "primary"],
    sizes[options?.size ?? "md"],
    options?.className,
  );
}

export function Button({
  variant = "primary",
  size = "md",
  className,
  ...props
}: ComponentProps<"button"> & { variant?: Variant; size?: Size }) {
  return <button className={buttonStyles({ variant, size, className })} {...props} />;
}

export function ButtonLink({
  href,
  variant = "primary",
  size = "md",
  className,
  children,
  ...props
}: ComponentProps<typeof Link> & { variant?: Variant; size?: Size }) {
  return (
    <Link href={href} className={buttonStyles({ variant, size, className })} {...props}>
      {children}
    </Link>
  );
}
