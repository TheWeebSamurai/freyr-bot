/** Private HTTP API the dashboard backend calls. Listens on its own port, apart from the public transcript site. */
import express from "express";
import { Client, DiscordAPIError, RESTJSONErrorCodes } from "discord.js";
import config from "../settings";
import { verify } from "./backendLink";
import { provisionTicket } from "./ticketChannel";
import { deliverOnce } from "./deliver";

export function startInternalApi(client: Client) {
    if (!config.ticket_shared_secret) {
        console.warn("[TICKETS] TICKET_SHARED_SECRET is not set: dashboard tickets are off.");
        return;
    }
    const app = express();
    app.use(express.raw({ type: "application/json", limit: "32kb" }));
    app.use((req, res, next) => {
        const raw = Buffer.isBuffer(req.body) ? req.body.toString("utf8") : "";
        if (!verify(config.ticket_shared_secret, req.headers, req.method, req.originalUrl, raw)) return res.status(401).json({ error: "unauthorized" });
        if (!client.isReady()) return res.status(503).json({ error: "not_ready" });
        req.body = JSON.parse(raw);
        next();
    });

    const fail = (res: express.Response, err: unknown) => {
        const gone = err instanceof DiscordAPIError && (err.code === RESTJSONErrorCodes.UnknownWebhook || err.code === RESTJSONErrorCodes.UnknownChannel);
        console.error("[TICKETS]", err instanceof Error ? err.message : err);
        res.status(gone ? 410 : 500).json({ error: gone ? "gone" : "failed" });
    };

    const creating = new Map<string, ReturnType<typeof provisionTicket>>();
    app.post("/internal/tickets", async (req, res) => {
        try {
            let job = creating.get(req.body.ticketId);
            if (!job) {
                job = provisionTicket(client, req.body).finally(() => creating.delete(req.body.ticketId));
                creating.set(req.body.ticketId, job);
            }
            res.json(await job);
        } catch (err) {
            fail(res, err);
        }
    });

    app.post("/internal/tickets/:id/messages", async (req, res) => {
        try {
            res.json({ discordMessageId: await deliverOnce(client, req.body) });
        } catch (err) {
            fail(res, err);
        }
    });

    app.listen(config.internal_port, () => console.log(`[TICKETS] Internal API on port ${config.internal_port}`));
}
