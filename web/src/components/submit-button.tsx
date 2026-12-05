"use client";
import { useFormStatus } from "react-dom";
import { btn } from "./ui";

export function SubmitButton({ children, variant = "primary", className = "", pendingText }: {
  children: React.ReactNode; variant?: keyof typeof btn; className?: string; pendingText?: string;
}) {
  const { pending } = useFormStatus();
  return (
    <button type="submit" disabled={pending} className={`${btn[variant]} ${className}`}>
      {pending ? pendingText ?? "Đang xử lý…" : children}
    </button>
  );
}
