export async function register() {
  if (process.env.NEXT_RUNTIME !== "nodejs") return;
  const { assertDeployConfig } = await import("./lib/config");
  assertDeployConfig();
}
