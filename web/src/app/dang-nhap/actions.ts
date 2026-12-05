"use server";
import { redirect } from "next/navigation";
import { checkCredentials } from "@/lib/auth";
import { createSession, deleteSession } from "@/lib/session";
import { HOME_BY_ROLE } from "@/lib/roles";

export type LoginState = { error?: string; username?: string } | undefined;

export async function login(_: LoginState, formData: FormData): Promise<LoginState> {
  const username = String(formData.get("username") ?? "").trim();
  const password = String(formData.get("password") ?? "");
  if (!username || !password) return { error: "Nhập tên đăng nhập và mật khẩu", username };
  const user = await checkCredentials(username, password);
  if (!user) return { error: "Sai tên đăng nhập hoặc mật khẩu", username };
  await createSession(user);
  redirect(HOME_BY_ROLE[user.role]);
}

export async function logout() {
  await deleteSession();
  redirect("/dang-nhap");
}
