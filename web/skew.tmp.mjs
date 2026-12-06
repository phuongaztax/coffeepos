import { chromium } from "@playwright/test";
const [base, pw] = process.argv.slice(2);
const b = await chromium.launch({ channel: "chrome" }); const p = await b.newPage();
const errs = []; p.on("pageerror", e => errs.push(e.message.slice(0, 200)));
await p.goto(base + "/dang-nhap");
await p.fill('input[name="username"]', "thungan1"); await p.fill('input[name="password"]', pw);
await p.click('button[type="submit"]'); await p.waitForURL(/ban-hang/);
const startedHtml = await (await fetch(base + "/dang-nhap")).text();
console.log("Tab mo o ban cu, co dpl:", startedHtml.includes("dpl="));
const t0 = Date.now();
while (Date.now() - t0 < 15 * 60_000) {           // chờ CI deploy bản mới (HTML có ?dpl=)
  try { if ((await (await fetch(base + "/dang-nhap")).text()).includes("dpl=")) break; } catch {}
  await new Promise(r => setTimeout(r, 10_000));
}
console.log("Ban moi da len sau", Math.round((Date.now() - t0) / 1000), "s");
for (const t of ["Quầy pha", "Đơn hàng", "Bán hàng", "Két & đóng ca", "Bán hàng"]) {
  await p.getByRole("link", { name: t }).first().click().catch(e => errs.push("click " + t));
  await p.waitForTimeout(2500);
  console.log(t.padEnd(14), "| loi trang:", await p.getByText("This page couldn").count(), "| url:", p.url().replace(base, ""));
}
console.log("pageerror:", errs.join(" || ") || "khong");
await b.close();
