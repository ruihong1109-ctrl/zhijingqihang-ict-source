declare namespace Cloudflare {
  interface Env {
    DB: D1Database;
    DEEPSEEK_API_KEY?: string;
    DEEPSEEK_MODEL?: string;
    AI_USER_DAILY_LIMIT?: string;
    AI_GLOBAL_DAILY_LIMIT?: string;
    ADMIN_USER_IDS?: string;
    TEACHER_USER_IDS?: string;
  }
}
