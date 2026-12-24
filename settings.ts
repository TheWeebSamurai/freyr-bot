/**
 * All settings come from environment variables; a local .env is read if there is one (it is gitignored).
 * Variables already set in the environment win over .env. See .env.example.
 * `npm run config-to-env` turns an old config.js into .env.
 */
import fs from "fs";
import path from "path";

const file = path.join(__dirname, ".env");
if (fs.existsSync(file)) process.loadEnvFile(file);

const env = (name: string) => process.env[name] ?? "";
const list = (name: string) => env(name).split(",").map((s) => s.trim()).filter(Boolean);

const config = {
    token: env("TOKEN"),
    beta_token: env("BETA_TOKEN"),
    // true = log in as the main bot instead of the beta one
    main_bot: env("BOT_MAIN") === "true",
    // true = ignore every server but GUILDID, and DMs. For a test copy sharing its token with the live bot.
    only_guild: env("ONLY_GUILD") === "true",
    clientId: env("CLIENTID"),
    bclient_id: env("BCLIENT_ID"),
    guildId: env("GUILDID"),
    prefix: env("PREFIX") || "!",
    suprtMessageId: env("SUPRTMESSAGEID"),
    api_key: env("API_KEY"),
    api_password: env("API_PASSWORD"),
    redis_url: env("REDIS_URL"),
    mongoose_url: env("MONGOOSE_URL"),
    ticket_handler_port: Number(env("TICKET_HANDLER_PORT") || 3000),
    discord_oauth_client_id: env("DISCORD_OAUTH_CLIENT_ID"),
    discord_oauth_client_scrt: env("DISCORD_OAUTH_CLIENT_SCRT"),
    discord_oauth_redirect: env("DISCORD_OAUTH_REDIRECT"),
    session_secret: env("SESSION_SECRET"),
    webhook_url: env("WEBHOOK_URL"),
    maintainenace: env("MAINTAINENACE") === "true",
    testers: list("TESTERS"),
    // Who may run /setup. Everything about channels and staff is set there and kept in the database.
    admin_user_ids: list("ADMIN_USER_IDS"),

    // Tickets shared with the dashboard
    backend_url: env("BACKEND_URL"),
    ticket_shared_secret: env("TICKET_SHARED_SECRET"),
    internal_port: Number(env("BOT_INTERNAL_PORT") || 3100),
    transcript_url: env("TRANSCRIPT_URL") || "https://tickets.freyrads.xyz",
    retention_days: Number(env("TICKET_RETENTION_DAYS") || 90),
    site_monitor: env("SITE_MONITOR") !== "false",
};

export const { api_password, prefix, session_secret, discord_oauth_client_id, discord_oauth_redirect } = config;
export default config;
