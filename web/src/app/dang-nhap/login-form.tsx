"use client";
import { useActionState } from "react";
import { login } from "./actions";
import { Alert, input, label } from "@/components/ui";
import { SubmitButton } from "@/components/submit-button";

export function LoginForm() {
  const [state, action] = useActionState(login, undefined);
  return (
    <form action={action} className="space-y-4">
      {state?.error && <Alert>{state.error}</Alert>}
      <div>
        <label htmlFor="username" className={label}>Tên đăng nhập</label>
        <input id="username" name="username" autoComplete="username" required defaultValue={state?.username} className={input} placeholder="vd: thungan1" />
      </div>
      <div>
        <label htmlFor="password" className={label}>Mật khẩu</label>
        <input id="password" name="password" type="password" autoComplete="current-password" required className={input} />
      </div>
      <SubmitButton className="w-full" pendingText="Đang đăng nhập…">Đăng nhập</SubmitButton>
    </form>
  );
}
