import { env } from "cloudflare:workers";
import { handlePlatform } from "../../../../runtime/platform/api.mjs";
export const dynamic = "force-dynamic";
async function handler(request: Request) {
  // Only the Sites dispatch supplies identity. Local password mode is never enabled here.
  return handlePlatform(request, { ...env, AUTH_MODE: "sites" }, {});
}
export { handler as GET, handler as POST, handler as PUT, handler as PATCH, handler as DELETE };
