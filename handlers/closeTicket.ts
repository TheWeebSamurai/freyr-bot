import { ActionRowBuilder, AttachmentBuilder, ButtonBuilder, ButtonStyle, EmbedBuilder, TextChannel } from "discord.js";
import { randomUUID } from "crypto";
import fs from "fs";
import path from "path";
import config from "../settings";
import { getBotSettings } from "../lib/botSettings";
import ticketmodel from "../models/ticketmodel";
import { callBackend } from "../lib/backendLink";
import { generateDiscordTranscript } from "./ticketCloseHandler";

/**
 * Closes the ticket in this channel. The dashboard is told first, so it stops accepting messages.
 * Returns false when the channel has no open ticket. Throws if the dashboard cannot be reached.
 */
export async function closeTicket(channel: TextChannel, reason: string): Promise<boolean> {
    const { status, data } = await callBackend("/internal/tickets/close", { channelId: channel.id, reason });
    if (status !== 200 && status !== 404) throw new Error(`Dashboard answered ${status}`);

    const expiresAt = new Date(Date.now() + 24 * 60 * 60 * 1000);
    const closing = { status: "CLOSED" as const, ticket_close_reason: reason, transcript_expiry: expiresAt };

    let ticket;
    if (status === 200) {
        if (data.alreadyClosed) return false;
        // The bot keeps a copy only long enough to serve the transcript.
        const messages = await history(channel);
        ticket = await ticketmodel.create({
            ...closing,
            ticket_id: `ticket-${randomUUID()}`, // unguessable: it is the transcript's address
            ticket_channel_id: channel.id,
            ticket_creator_id: data.discordUserId ?? "dashboard",
            ticket_type: data.type,
            ticket_title: data.title,
            ticket_description: data.description,
            opened_at: data.createdAt,
            messages,
            users: [...new Map(messages.map((m) => [m.author_name, { user_id: m.author_id, user_name: m.author_name, user_profile_picture: m.author_avatar }])).values()],
        });
    } else {
        // A ticket opened before the dashboard had tickets.
        ticket = await ticketmodel.findOneAndUpdate({ ticket_channel_id: channel.id, status: { $ne: "CLOSED" } }, closing, { returnDocument: "after" });
        if (!ticket) return false;
    }

    const filePath = path.join(process.cwd(), "transcripts", `${ticket.ticket_id}.html`);
    fs.mkdirSync(path.dirname(filePath), { recursive: true });
    fs.writeFileSync(filePath, generateDiscordTranscript(ticket));
    setTimeout(() => fs.unlink(filePath, () => {}), 24 * 60 * 60 * 1000);

    const embed = new EmbedBuilder()
        .setColor(0x7cff00)
        .setTitle("🎟️ Freyr Ticket Manager")
        .setDescription("**Your ticket transcript is ready.**\n\n📄 Please download and store this transcript safely.\n⏳ **This link expires in 24 hours.**")
        .setFooter({ text: "Freyr • Secure Ticket System" })
        .setTimestamp();
    const link = new ActionRowBuilder<ButtonBuilder>().addComponents(
        new ButtonBuilder().setLabel("Ticket Transcript").setEmoji("🎫").setStyle(ButtonStyle.Link).setURL(`${config.transcript_url}/render-transcript/${ticket.ticket_id}`),
    );

    if (/^\d+$/.test(ticket.ticket_creator_id)) {
        try {
            const user = await channel.client.users.fetch(ticket.ticket_creator_id);
            await user.send({ content: `📄 Your ticket has been closed.\n**Reason:** ${reason}`, embeds: [embed], components: [link], allowedMentions: { parse: [] } });
        } catch (err) {
            console.error("Could not DM user:", err instanceof Error ? err.message : err);
        }
    }

    // Report transcripts never go to the general staff log.
    const { logChannelId } = await getBotSettings();
    if (data?.type !== "report" && logChannelId) {
        try {
            const log = (await channel.client.channels.fetch(logChannelId)) as TextChannel;
            await log.send({ content: "🎫[Ticket-System] A ticket has been closed!", files: [new AttachmentBuilder(filePath, { name: `${ticket.ticket_id}.html` })] });
        } catch (err) {
            console.error("Could not log the transcript:", err instanceof Error ? err.message : err);
        }
    }
    return true;
}

async function history(channel: TextChannel) {
    const all = [];
    let before: string | undefined;
    while (all.length < 2000) {
        const page = await channel.messages.fetch({ limit: 100, before });
        all.push(...page.values());
        if (page.size < 100) break;
        before = page.last()!.id;
    }
    return all
        .reverse()
        .filter((m) => m.content)
        .map((m) => ({ author_id: m.author.id, author_name: m.author.username, author_avatar: m.author.displayAvatarURL(), content: m.content, timestamp: m.createdAt }));
}
