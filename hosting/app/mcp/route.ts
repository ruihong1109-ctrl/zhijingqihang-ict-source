import { env } from "cloudflare:workers";
import { handleNewsSchedulerMcp } from "../../runtime/platform/news-scheduler-mcp.mjs";

export const dynamic = "force-dynamic";
async function handler(request: Request): Promise<Response> {
  // Sites dispatch is the sole trusted source of caller identity headers.
  return handleNewsSchedulerMcp(request, { ...env, AUTH_MODE: "sites" }, {
    onDiagnostic: diagnostic => console.info("news-scheduler-mcp", diagnostic),
  });
}
export { handler as POST, handler as GET, handler as PUT, handler as PATCH, handler as DELETE, handler as OPTIONS, handler as HEAD };
