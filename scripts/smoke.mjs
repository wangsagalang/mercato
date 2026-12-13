import { chromium } from "playwright";
import fs from "node:fs";

const base = process.env.BASE_URL ?? "http://localhost:3000";
const launchOptions = process.env.CHROME_PATH
  ? { executablePath: process.env.CHROME_PATH, headless: true }
  : process.env.CI
    ? { headless: true }
    : { channel: "chrome", headless: true };
const browser = await chromium.launch(launchOptions);
const errors = [];

function watch(page, label) {
  page.on("pageerror", (error) => errors.push(`${label} pageerror: ${error.message}`));
  page.on("console", (message) => {
    if (message.type() === "error") errors.push(`${label} console: ${message.text()}`);
  });
}

const today = new Date(Date.now() + 7 * 3600 * 1000).toISOString().slice(0, 10);

async function login(page, email, password) {
  await page.goto(`${base}/login`, { waitUntil: "domcontentloaded" });
  await page.fill("#email", email);
  await page.fill("#password", password);
  await page.getByRole("button", { name: /^Masuk$/ }).click();
  await page.waitForURL("**/dashboard", { timeout: 30000 });
}

try {
  // 1. User login
  const userContext = await browser.newContext({ viewport: { width: 1440, height: 1000 } });
  const user = await userContext.newPage();
  watch(user, "user");
  await login(user, "demo@mercato.id", "Mercato123!");
  console.log("PASS login user");

  // 2. Watchlist toggle
  await user.goto(`${base}/prices/beras-medium`, { waitUntil: "domcontentloaded" });
  const watchButton = user.locator('button[title="Tambahkan ke watchlist"]').first();
  if (await watchButton.count()) {
    await watchButton.click();
    await user.waitForTimeout(1500);
    await user.goto(`${base}/dashboard`, { waitUntil: "domcontentloaded" });
    const body = await user.textContent("body");
    if (!body?.includes("Beras Medium")) throw new Error("Watchlist item not shown on dashboard");
    console.log("PASS watchlist toggle");
  } else {
    console.log("SKIP watchlist (already watched)");
  }

  // 3. Community submission with evidence upload
  const png = Buffer.from(
    "iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNk+A8AAQUBAScY42YAAAAASUVORK5CYII=",
    "base64",
  );
  await user.goto(`${base}/community`, { waitUntil: "domcontentloaded" });
  await user.waitForTimeout(1200);
  await user.selectOption("#commodity_id", { label: "Cabai Merah Keriting" });
  await user.selectOption("#market_id", { index: 0 });
  await user.fill("#price", "48200");
  await user.fill("#observation_date", today);
  await user.fill("#notes", "Uji smoke test: harga dari blok sayur, kualitas baik.");
  await user.setInputFiles("#evidence_file", { name: "bukti.png", mimeType: "image/png", buffer: png });
  await user.getByRole("button", { name: /Kirim laporan/ }).click();
  await user.getByText(/Laporan diterima|ditandai untuk pemeriksaan/).first().waitFor({ timeout: 20000 });
  console.log("PASS community submission + evidence upload");

  // 3b. Price alert
  await user.goto(`${base}/alerts`, { waitUntil: "domcontentloaded" });
  await user.waitForTimeout(800);
  await user.selectOption("#alert-commodity-page", { label: "Cabai Rawit Merah" });
  await user.selectOption("#alert-condition-page", "above");
  await user.fill("#alert-threshold-page", "1");
  await user.getByRole("button", { name: /Buat peringatan/ }).click();
  await user.getByText(/Peringatan harga dibuat|kondisinya sudah terpenuhi|Peringatan dibuat/).first().waitFor({ timeout: 20000 });
  console.log("PASS price alert create");


  // screenshots
  fs.mkdirSync("screenshots", { recursive: true });
  await user.goto(`${base}/overview`, { waitUntil: "domcontentloaded" });
  await user.screenshot({ path: "screenshots/overview.png", fullPage: true });

  // 4. Admin login
  const adminContext = await browser.newContext({ viewport: { width: 1440, height: 1000 } });
  const admin = await adminContext.newPage();
  watch(admin, "admin");
  await login(admin, "admin@mercato.id", "Mercato123!");
  await admin.goto(`${base}/admin`, { waitUntil: "domcontentloaded" });
  console.log("PASS admin dashboard");
  await admin.screenshot({ path: "screenshots/admin.png", fullPage: true });

  // 5. Approve submission
  await admin.goto(`${base}/admin/moderation`, { waitUntil: "domcontentloaded" });
  const approve = admin.getByRole("button", { name: /Setujui/ }).first();
  if (await approve.count()) {
    await approve.click();
    await admin.getByText(/Laporan disetujui/).waitFor({ timeout: 20000 });
    console.log("PASS moderation approve");
  } else {
    console.log("SKIP moderation (empty queue)");
  }

  // 5. Reject another pending submission
  await admin.goto(`${base}/admin/moderation`, { waitUntil: "domcontentloaded" });
  const rejectDetails = admin.locator("details").filter({ hasText: "Tolak laporan" }).first();
  if (await rejectDetails.count()) {
    await rejectDetails.locator("summary").click();
    await rejectDetails.locator('textarea[name="reason"]').fill("Uji smoke test: data tidak lengkap.");
    await rejectDetails.locator('button[type="submit"]').click();
    await admin.getByText(/Laporan ditolak\. Kontributor/).first().waitFor({ timeout: 20000 });
    console.log("PASS moderation reject");
  } else {
    console.log("SKIP moderation reject (empty queue)");
  }

  // 6. Edit price
  await admin.goto(`${base}/admin/prices`, { waitUntil: "domcontentloaded" });
  await admin.getByRole("link", { name: "Edit" }).first().click();
  await admin.waitForURL("**/admin/prices/**");
  const priceInput = admin.locator("#price");
  const current = Number(await priceInput.inputValue());
  await priceInput.fill(String(current + 100));
  await admin.fill("#reason", "Uji smoke test koreksi harga.");
  await admin.getByRole("button", { name: /Simpan perubahan/ }).click();
  await admin.getByText(/Observasi diperbarui/).waitFor({ timeout: 20000 });
  console.log("PASS price update");

  // 7. CSV import
  await admin.goto(`${base}/admin/import`, { waitUntil: "domcontentloaded" });
  const csv = `commodity,market,price,unit,date,source,reference
beras-medium,pasar-johar,14150,kg,${today},Input Manual Admin MERCATO,Smoke import`;
  await admin.fill("#csv_text", csv);
  await admin.getByRole("button", { name: /Jalankan impor/ }).click();
  await admin.getByText(/baris diimpor/).waitFor({ timeout: 20000 });
  console.log("PASS csv import");

  // 8. AI assistant
  await user.goto(`${base}/assistant`, { waitUntil: "networkidle" });
  await user.waitForTimeout(1500);
  await user.fill("#assistant-question", "Pasar mana yang harga cabai rawit tertinggi?");
  await user.waitForFunction(
    () => {
      const button = [...document.querySelectorAll("button")].find(
        (item) => item.textContent?.trim() === "Tanya",
      );
      return Boolean(button && !button.disabled);
    },
    { timeout: 30000 },
  );
  await user.getByRole("button", { name: /^Tanya$/ }).click();
  await user.getByText("Ringkasan", { exact: true }).waitFor({ timeout: 30000 });
  const answerText = await user.textContent("body");
  if (!answerText?.includes("Sumber data")) throw new Error("Assistant answer missing sources");

  // Follow-up using the same conversation context
  await user.waitForTimeout(500);
  await user.fill("#assistant-question", "Kalau di Surabaya bagaimana?");
  await user.getByRole("button", { name: /^Tanya$/ }).click();
  await user.getByText(/Melanjutkan konteks|Melanjutkan percakapan/).first().waitFor({ timeout: 30000 });
  console.log("PASS assistant + multi-turn context");


  // 9. Admin master data + API keys
  for (const path of ["/admin/taxonomy", "/admin/audit", "/admin/api-keys", "/admin/markets", "/admin/sources"]) {
    const response = await admin.request.get(`${base}${path}`);
    if (response.status() !== 200) throw new Error(`${path} returned ${response.status()}`);
  }
  await admin.goto(`${base}/admin/api-keys`, { waitUntil: "networkidle" });
  await admin.fill("#key-name", "smoke-test-key");
  await admin.getByRole("button", { name: /Generate key/ }).click();
  await admin.getByText(/Key baru — salin sekarang/).waitFor({ timeout: 20000 });
  const apiKey = (await admin.locator("form code").first().textContent())?.trim() ?? "";
  if (!apiKey.startsWith("mk_live_")) throw new Error("API key not generated");
  const apiResponse = await admin.request.get(`${base}/api/v1/commodities`, {
    headers: { Authorization: `Bearer ${apiKey}` },
  });
  if (apiResponse.status() !== 200) throw new Error(`API key request returned ${apiResponse.status()}`);
  console.log("PASS admin master data + API key");

  // 10. Settings page
  await admin.goto(`${base}/settings`, { waitUntil: "networkidle" });
  if (!(await admin.textContent("body")).includes("Pengaturan akun")) {
    throw new Error("Settings page missing");
  }
  console.log("PASS settings page");

  // 11. Public pages smoke
  const publicPages = ["/", "/overview", "/prices", "/prices/cabai-rawit-merah", "/compare", "/intelligence", "/assistant", "/community", "/api-docs", "/privacy", "/terms", "/sitemap.xml", "/robots.txt"];
  for (const path of publicPages) {
    await admin.goto(`${base}${path}`, { waitUntil: "domcontentloaded" });
    const status = (await admin.request.get(`${base}${path}`)).status();
    if (status !== 200) throw new Error(`${path} returned ${status}`);
  }
  console.log("PASS public pages");
} catch (error) {
  console.error("FAIL", error.message);
  process.exitCode = 1;
} finally {
  console.log("--- console/page errors ---");
  const unique = [...new Set(errors)].filter(
    (message) => !message.includes("favicon") && !message.includes("React DevTools"),
  );
  console.log(unique.slice(0, 20).join("\n") || "none");
  await browser.close();
}
