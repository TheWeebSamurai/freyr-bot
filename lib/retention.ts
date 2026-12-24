/**
 * The bot's own leftovers. The dashboard deletes ticket data; the bot drops its records of closed tickets (with their
 * messages) and of deliveries after TICKET_RETENTION_DAYS (0 keeps them).
 */
import config from "../settings";
import ticketmodel from "../models/ticketmodel";
import delivery from "../models/ticketDelivery";

const DAY = 24 * 60 * 60 * 1000;

export async function purge() {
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
