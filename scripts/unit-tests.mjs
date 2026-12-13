import assert from "node:assert/strict";
import { parseCsv, parseDateId, parsePriceId, normalizeHeaders } from "../src/lib/csv.ts";
import { commoditySearchScore, searchCommodities } from "../src/lib/search.ts";
import { safeRedirectPath } from "../src/lib/redirects.ts";
import { apiKeyRequired, assertDeployConfig, demoMode, readOnlyMode, siteUrl } from "../src/lib/config.ts";
import { hashPasswordAsync, verifyPasswordAsync } from "../src/lib/password.ts";
import { passwordSchema } from "../src/lib/validation.ts";

let passed = 0;
async function test(name, fn) {
  try {
    await fn();
    passed += 1;
    console.log(`PASS ${name}`);
  } catch (error) {
    console.error(`FAIL ${name}: ${error.message}`);
    process.exitCode = 1;
  }
}

await test("parsePriceId: plain, rupiah, dot thousands", () => {
  assert.equal(parsePriceId("58200"), 58200);
  assert.equal(parsePriceId("Rp 15.400"), 15400);
  assert.equal(parsePriceId("15,400"), 15400);
  assert.equal(parsePriceId("abc"), null);
  assert.equal(parsePriceId("-100"), -100);
});

await test("parseDateId: ISO, DMY, invalid", () => {
  assert.equal(parseDateId("2026-12-12"), "2026-12-12");
  assert.equal(parseDateId("05/01/2026"), "2026-01-05");
  assert.equal(parseDateId("2026-02-30"), null);
  assert.equal(parseDateId("12/13/2026"), null);
});

await test("parseCsv: quoted values and semicolon delimiter", () => {
  const csv = 'komoditas;pasar;harga\n"Beras, Premium";Pasar Johar;15400\n';
  const parsed = parseCsv(csv);
  assert.deepEqual(parsed.headers, ["komoditas", "pasar", "harga"]);
  assert.equal(parsed.records.length, 1);
  assert.equal(parsed.records[0].values[0], "Beras, Premium");
  assert.deepEqual(normalizeHeaders(parsed.headers), ["commodity", "market", "price"]);
});

await test("search: synonym cabe and telor", () => {
  assert.ok(commoditySearchScore({ name: "Cabai Rawit Merah", category_name: "Sayuran", description: null }, "cabe") > 0);
  assert.ok(commoditySearchScore({ name: "Telur Ayam", category_name: "Telur & Susu", description: null }, "telor") > 0);
  assert.equal(commoditySearchScore({ name: "Beras Premium", category_name: "Beras & Serealia", description: null }, "udang"), 0);
});

await test("search: exact name ranks above description match", () => {
  const rows = [
    { name: "Beras Premium", category_name: "Beras & Serealia", description: "beras premium" },
    { name: "Jagung Pipil", category_name: "Beras & Serealia", description: "bahan beras" },
  ];
  const results = searchCommodities(rows, "beras");
  assert.equal(results[0].row.name, "Beras Premium");
  assert.ok(results[0].score > results[1].score);
});

await test("safeRedirectPath: only same-origin absolute paths", () => {
  assert.equal(safeRedirectPath("/overview", "/dashboard"), "/overview");
  assert.equal(safeRedirectPath("/prices?q=beras#x", "/dashboard"), "/prices?q=beras#x");
  assert.equal(safeRedirectPath("//evil.example", "/dashboard"), "/dashboard");
  assert.equal(safeRedirectPath("/\\evil.example", "/dashboard"), "/dashboard");
  assert.equal(safeRedirectPath("https://evil.example", "/dashboard"), "/dashboard");
  assert.equal(safeRedirectPath("", "/dashboard"), "/dashboard");
  assert.equal(safeRedirectPath(null, "/dashboard"), "/dashboard");
});

await test("config: API key required by default in production", () => {
  assert.equal(apiKeyRequired({ NODE_ENV: "development" }), false);
  assert.equal(apiKeyRequired({ NODE_ENV: "production" }), true);
  assert.equal(apiKeyRequired({ NODE_ENV: "production", MERCATO_REQUIRE_API_KEY: "false" }), false);
  assert.equal(apiKeyRequired({ NODE_ENV: "production", MERCATO_REQUIRE_API_KEY: "true" }), true);
});

await test("config: public production needs explicit guardrails", () => {
  const base = {
    NODE_ENV: "production",
    NEXT_PUBLIC_SITE_URL: "https://mercato.example",
    TRUST_PROXY: "true",
    MERCATO_REQUIRE_API_KEY: "false",
  };
  assert.doesNotThrow(() => assertDeployConfig(base));
  assert.throws(() => assertDeployConfig({ NODE_ENV: "production" }));
  assert.throws(() => assertDeployConfig({ NODE_ENV: "production", NEXT_PUBLIC_SITE_URL: "" }));
  assert.throws(() => assertDeployConfig({ ...base, TRUST_PROXY: "" }));
  assert.throws(() => assertDeployConfig({ ...base, MERCATO_REQUIRE_API_KEY: "" }));
  assert.throws(() => assertDeployConfig({ ...base, NEXT_PUBLIC_SITE_URL: "http://mercato.example" }));
  assert.doesNotThrow(() =>
    assertDeployConfig({ NODE_ENV: "production", NEXT_PUBLIC_SITE_URL: "http://localhost:3000" }),
  );
  assert.doesNotThrow(() => assertDeployConfig({ NODE_ENV: "development" }));
});

await test("config: demo seeding is off in production unless opted in", () => {
  assert.equal(demoMode({ NODE_ENV: "development" }), true);
  assert.equal(demoMode({ NODE_ENV: "production" }), false);
  assert.equal(demoMode({ NODE_ENV: "production", MERCATO_SEED_DEMO: "true" }), true);
  assert.equal(demoMode({ NODE_ENV: "development", MERCATO_SEED_DEMO: "false" }), false);
});

await test("config: read-only mode is explicit", () => {
  assert.equal(readOnlyMode({}), false);
  assert.equal(readOnlyMode({ MERCATO_READ_ONLY: "true" }), true);
  assert.equal(readOnlyMode({ MERCATO_READ_ONLY: "false" }), false);
  assert.equal(readOnlyMode({ VERCEL: "1" }), true);
  assert.equal(readOnlyMode({ VERCEL: "1", MERCATO_READ_ONLY: "false" }), false);
  assert.equal(apiKeyRequired({ NODE_ENV: "production", MERCATO_READ_ONLY: "true" }), false);
});

await test("config: site URL falls back to the Vercel domain", () => {
  assert.equal(siteUrl({ NEXT_PUBLIC_SITE_URL: "https://a.example" }), "https://a.example");
  assert.equal(
    siteUrl({ VERCEL_PROJECT_PRODUCTION_URL: "mercato-galer1.vercel.app" }),
    "https://mercato-galer1.vercel.app",
  );
  assert.equal(siteUrl({}), "http://localhost:3000");
});

await test("password: async hash and verify", async () => {
  const stored = await hashPasswordAsync("Abc12345");
  assert.equal(await verifyPasswordAsync("Abc12345", stored), true);
  assert.equal(await verifyPasswordAsync("wrong", stored), false);
  assert.equal(await verifyPasswordAsync("Abc12345", "plain"), false);
});

await test("password: policy requires letters and digits", () => {
  assert.equal(passwordSchema.safeParse("Abc12345").success, true);
  assert.equal(passwordSchema.safeParse("12345678").success, false);
  assert.equal(passwordSchema.safeParse("abcdefgh").success, false);
  assert.equal(passwordSchema.safeParse("Ab1").success, false);
});

console.log(`\n${passed} pengujian lulus.`);
