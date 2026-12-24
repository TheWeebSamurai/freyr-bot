/**
 * The bot's own leftovers. The dashboard deletes ticket data; the bot drops its transcript copies and delivery
 * records after TICKET_RETENTION_DAYS (0 keeps them), and transcript files once their 24-hour link has run out.
 */
import fs from "fs";
import path from "path";
import config from "../settings";
import ticketmodel from "../models/ticketmodel";
import delivery from "../models/ticketDelivery";

const DAY = 24 * 60 * 60 * 1000;

export async function purge() {
    const dir = path.join(process.cwd(), "transcripts");
    for (const name of fs.existsSync(dir) ? fs.readdirSync(dir) : []) {
        const file = path.join(dir, name);
        if (name.endsWith(".html") && Date.now() - fs.statSync(file).mtimeMs > DAY) fs.unlinkSync(file); // also after a restart
    }

    if (config.retention_days <= 0) return;
    const before = new Date(Date.now() - config.retention_days * DAY);
    // ticket_type is only set on tickets from the dashboard system: history from before it is left alone.
    await ticketmodel.deleteMany({ ticket_type: { $exists: true }, transcript_expiry: { $lt: before } });
    await delivery.deleteMany({ createdAt: { $lt: before } });
}

export function startRetention() {
    const safely = () => purge().catch((err) => console.error("[retention]", err.message));
    setTimeout(safely, 60_000);
    setInterval(safely, 6 * 60 * 60 * 1000);
}
