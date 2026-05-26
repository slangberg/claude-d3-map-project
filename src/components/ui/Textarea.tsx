"use client";

import { TextareaHTMLAttributes } from "react";

interface TextareaProps extends TextareaHTMLAttributes<HTMLTextAreaElement> {
  label?: string;
}

export function Textarea({ label, id, className = "", ...props }: TextareaProps) {
  return (
    <div className="flex flex-col gap-1.5">
      {label && (
        <label htmlFor={id} className="text-[10px] font-bold uppercase tracking-widest text-zinc-500">
          {label}
        </label>
      )}
      <textarea
        id={id}
        rows={4}
        className={`w-full border-2 border-zinc-700 bg-zinc-800 px-3 py-2 text-sm text-zinc-100 placeholder:text-zinc-600 focus:border-blue-500 focus:outline-none resize-y transition-colors ${className}`}
        {...props}
      />
    </div>
  );
}
