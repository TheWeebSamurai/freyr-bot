/** Copies what is written in a ticket's Discord channel to the dashboard. */
import { Client, Message, MessageType, TextChannel } from "discord.js";
import { callBackend } from "./backendLink";
import { isStaffHere } from "./staff";

export const isTicketChannel = (channel: unknown): channel is TextChannel => (channel as TextChannel)?.topic?.startsWith("ticket:") === true;

/** Not copied: bots and webhooks (that is how dashboard messages arrive, so no echo), system notes and bot commands. */
function ignored(message: Message) {
    if (message.author.bot || message.webhookId) return true;
    if (message.type !== MessageType.Default && message.type !== MessageType.Reply) return true;
    return message.client.no_pref_commands.has(message.content.trim().split(/ +/)[0]?.toLowerCase());
}

/** Stickers are not copied, so say there was one. Files travel separately. */
export const textOf = (message: Message) => [message.cleanContent, message.stickers.size ? "(sent a sticker)" : ""].filter(Boolean).join("\n");

export async function relay(message: Message) {
    if (!isTicketChannel(message.channel) || ignored(message) || (!textOf(message) && !message.attachments.size)) return;
    const member = message.member ?? (await message.guild!.members.fetch(message.author.id).catch(() => null));
    if (!member) return;

    const { status } = await callBackend("/internal/tickets/messages", {
        channelId: message.channelId,
        discordMessageId: message.id,
        content: textOf(message),
        attachments: [...message.attachments.values()].map((a) => ({ url: a.url, name: a.name, size: a.size })),
        createdAt: message.createdTimestamp,
        isStaff: await isStaffHere(member, message.channel),
        author: {
            id: member.id,
            name: member.displayName,
            avatarUrl: member.displayAvatarURL({ extension: "png", size: 128 }),
            decorationUrl: message.author.avatarDecorationURL() ?? undefined,
        },
    });
    if (status >= 500) console.error(`[TICKETS] message not copied (${status}); the next catch-up will retry`);
}

/** Sends anything written while the bot or the dashboard was down. The dashboard ignores what it already has. */
export async function catchUp(client: Client) {
    const { status, data } = await callBackend("/internal/tickets/open", {});
    if (status !== 200) return;
    for (const ticket of data.tickets) {
        const channel = await client.channels.fetch(ticket.channelId).catch(() => null);
        if (!isTicketChannel(channel)) continue;
        const known = new Set<string>(ticket.known);
        const recent = await channel.messages.fetch({ limit: 100 });
        for (const message of [...recent.values()].reverse()) {
            if (!known.has(message.id)) await relay(message);
        }
    }
}
