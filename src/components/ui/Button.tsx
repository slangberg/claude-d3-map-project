"use client";

import { ButtonHTMLAttributes } from "react";

interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: "primary" | "secondary" | "danger" | "ghost";
  size?: "sm" | "md";
}

export function Button({
  variant = "primary",
  size = "md",
  className = "",
  children,
  ...props
}: ButtonProps) {
  const base =
    "inline-flex items-center justify-center font-bold uppercase tracking-widest transition-colors focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-offset-zinc-900 disabled:opacity-40 disabled:cursor-not-allowed";

  const variants = {
    primary:
      "bg-blue-600 text-white hover:bg-blue-500 focus:ring-blue-500 border-2 border-blue-600 hover:border-blue-500",
    secondary:
      "bg-zinc-800 text-zinc-200 hover:bg-zinc-700 border-2 border-zinc-600 hover:border-zinc-500 focus:ring-zinc-600",
    danger:
      "bg-red-700 text-white hover:bg-red-600 focus:ring-red-500 border-2 border-red-700 hover:border-red-600",
    ghost:
      "text-zinc-400 hover:bg-zinc-800 hover:text-zinc-100 focus:ring-zinc-600 border-2 border-transparent hover:border-zinc-700",
  };

  const sizes = {
    sm: "px-3 py-1.5 text-[10px] gap-1",
    md: "px-5 py-2.5 text-xs gap-2",
  };

  return (
    <button className={`${base} ${variants[variant]} ${sizes[size]} ${className}`} {...props}>
      {children}
    </button>
  );
}
