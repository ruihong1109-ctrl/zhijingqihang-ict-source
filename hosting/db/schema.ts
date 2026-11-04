// The API uses explicit SQL rather than an ORM. Its authoritative initial schema is
// ../../platform/schema.sql, deployed through drizzle/0000_platform_initial.sql.
// Later schema changes MUST append a custom Drizzle migration, keeping all existing
// SQL and journal entries immutable after publication. Do not run automatic schema
// diff generation against this empty module: it does not describe the live tables.
export {};
