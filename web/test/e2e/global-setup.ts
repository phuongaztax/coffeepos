import { resetTestDatabase } from "../support/test-db";

/** Dựng lại DB test (có chốt an toàn tên *_test) trước mỗi lần chạy Playwright. */
export default async function globalSetup() {
  await resetTestDatabase();
}
