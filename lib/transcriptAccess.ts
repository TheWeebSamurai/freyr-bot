/** Who may open a saved transcript. The web server has no Discord client of its own, so index.ts hands it one. */
import type { Client } from "discord.js";
import config from "../settings";
import ticketmodel from "../models/ticketmodel";
import { getBotSettings } from "./botSettings";
import { boss, listed } from "./staff";
import { mayRead } from "./webAuth";

let client: Client | undefined;
export const useClient = (bot: Client) => void (client = bot);

export async function canReadTranscript(viewerId: string, transcriptId: string) {
    const ticket = await ticketmodel.findOne({ ticket_id: transcriptId }, "ticket_creator_id ticket_type");
    if (!ticket) return false;
    if (ticket.ticket_creator_id === viewerId) return true;

    const guild = await client?.guilds.fetch(config.guildId).catch(() => null);
    const member = await guild?.members.fetch(viewerId).catch(() => null);
    if (!member) return false;
    const settings = await getBotSettings();
    return mayRead(viewerId, ticket, {
        staff: boss(member) || listed(member, settings.staff),
        reportStaff: boss(member) || listed(member, settings.reportStaff),
    });
}
