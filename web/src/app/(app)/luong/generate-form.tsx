"use client";
import { useActionState } from "react";
import { generatePayrollAction } from "./actions";
import { Alert, input, label } from "@/components/ui";
import { SubmitButton } from "@/components/submit-button";

export function GenerateForm({ period }: { period: string }) {
  const [state, action] = useActionState(generatePayrollAction, undefined);
  return (
    <form action={action} className="flex flex-wrap items-end gap-2">
      <div><label className={label} htmlFor="gp">Kỳ lương</label><input id="gp" name="period" type="month" defaultValue={period} required className={input} /></div>
      <SubmitButton pendingText="Đang tính…">Tạo / tính lại bảng lương</SubmitButton>
      {state && <div className="w-full">{state.ok ? <Alert tone="green">{state.message}</Alert> : <Alert>{state.error}</Alert>}</div>}
    </form>
  );
}
