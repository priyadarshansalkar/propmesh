import { Slot } from "@radix-ui/react-slot";
import { cva } from "class-variance-authority";
import { clsx } from "clsx";
import type { ComponentProps } from "react";
import { twMerge } from "tailwind-merge";

const buttonStyles = cva(
  "inline-flex min-h-11 items-center justify-center gap-2 rounded-md px-4 text-sm font-medium " +
  "bg-primary text-white hover:opacity-90 focus-visible:outline-2 focus-visible:outline-offset-4 " +
  "focus-visible:outline-primary disabled:pointer-events-none disabled:opacity-50",
);

export function Button({ asChild, className, type, ...props }: ComponentProps<"button"> & {
  asChild?: boolean;
}) {
  const classes = twMerge(clsx(buttonStyles(), className));
  if (asChild) return <Slot className={classes} {...props} />;
  return <button type={type ?? "button"} className={classes} {...props} />;
}
