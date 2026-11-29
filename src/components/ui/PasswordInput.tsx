"use client";

import { InputHTMLAttributes, useState } from "react";

interface PasswordInputProps extends Omit<InputHTMLAttributes<HTMLInputElement>, "type"> {
  id: string;
  label: string;
}

/** Password field with a Show/Hide toggle. Styled to match `Input`. */
export function PasswordInput({ id, label, className = "", ...props }: PasswordInputProps) {
  const [visible, setVisible] = useState(false);

  return (
    <div className="flex flex-col gap-1.5">
      <label htmlFor={id} className="text-[10px] font-bold uppercase tracking-widest text-zinc-500">
        {label}
      </label>
      <div className="relative">
        <input
          id={id}
          type={visible ? "text" : "password"}
          className={`w-full border-2 border-zinc-700 bg-zinc-800 py-2 pl-3 pr-16 text-sm text-zinc-100 placeholder:text-zinc-600 focus:border-blue-500 focus:outline-none transition-colors aria-[invalid=true]:border-red-500 ${className}`}
          {...props}
        />
        <button
          type="button"
          onClick={() => setVisible(!visible)}
          aria-label={visible ? `Hide ${label.toLowerCase()}` : `Show ${label.toLowerCase()}`}
          aria-pressed={visible}
          aria-controls={id}
          className="absolute inset-y-0 right-0 px-3 text-[10px] font-bold uppercase tracking-widest text-zinc-400 hover:text-zinc-100 focus:outline-none focus-visible:text-zinc-100"
        >
          {visible ? "Hide" : "Show"}
        </button>
      </div>
    </div>
  );
}
