/**
 * Signed calls between the bot and the dashboard backend, both directions.
 * Signature = HMAC-SHA256(TICKET_SHARED_SECRET, "<timestamp>.<METHOD>.<path>.<body>"), valid for 5 minutes.
 * The backend has the same code in lib/botLink.ts.
 */
import crypto from "crypto";
import config from "../settings";

const MAX_AGE_MS = 5 * 60 * 1000;

export function sign(secret: string, timestamp: string, method: string, path: string, body: string) {
    return crypto.createHmac("sha256", secret).update(`${timestamp}.${method}.${path}.${body}`).digest("hex");
}

export function verify(secret: string, headers: Record<string, unknown>, method: string, path: string, body: string, now = Date.now()) {
    if (!secret) return false;
    const timestamp = String(headers["x-freyr-timestamp"] || "");
    const given = Buffer.from(String(headers["x-freyr-signature"] || ""));
    const wanted = Buffer.from(sign(secret, timestamp, method, path, body));
    return Math.abs(now - Number(timestamp)) < MAX_AGE_MS && given.length === wanted.length && crypto.timingSafeEqual(given, wanted);
}

export async function callBackend(path: string, payload: unknown, timeoutMs = 45_000): Promise<{ status: number; data: any }> {
    const body = JSON.stringify(payload);
    const timestamp = String(Date.now());
    try {
        const response = await fetch(config.backend_url + path, {
            method: "POST",
            headers: {
                "content-type": "application/json",
                "x-freyr-timestamp": timestamp,
                "x-freyr-signature": sign(config.ticket_shared_secret, timestamp, "POST", path, body),
            },
            body,
            signal: AbortSignal.timeout(timeoutMs), // long by default: opening a ticket creates a channel before it answers
        });
        return { status: response.status, data: await response.json().catch(() => null) };
    } catch {
        return { status: 502, data: null };
    }
}
