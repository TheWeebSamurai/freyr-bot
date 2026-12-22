import { Client, SnowflakeUtil, TextChannel, WebhookClient } from "discord.js";
import delivery from "../models/ticketDelivery";
import discord_links from "./discordLinks";
import { webhookName } from "./webhookName";

export interface OutgoingMessage {
    messageId: string;
    channelId: string;
    webhookId: string;
    webhookToken: string;
    userId: number;
    username: string;
    content: string;
}

const running = new Map<string, Promise<string>>();

/** Posts a dashboard message once, however many times the backend asks. Returns the Discord message id. */
export function deliverOnce(client: Client, message: OutgoingMessage) {
    let job = running.get(message.messageId);
    if (!job) {
        job = post(client, message).finally(() => running.delete(message.messageId));
        running.set(message.messageId, job);
    }
    return job;
}

async function post(client: Client, message: OutgoingMessage) {
    const claim = await delivery.findOneAndUpdate(
        { messageId: message.messageId },
        { $setOnInsert: { messageId: message.messageId } },
        { upsert: true, returnDocument: "before" },
    );
    if (claim?.discordMessageId) return claim.discordMessageId;
    // Claimed before but never recorded: the bot may have stopped just after posting, so look for it first.
    let discordMessageId = claim ? await alreadyPosted(client, message, claim.createdAt) : undefined;

    if (!discordMessageId) {
        const webhook = new WebhookClient({ id: message.webhookId, token: message.webhookToken });
        const sent = await webhook.send({
            content: message.content,
            username: webhookName(message.username),
            avatarURL: await discord_links.avatarOf(client, message.userId),
            allowedMentions: { parse: [] }, // dashboard users can never ping anyone
        });
        discordMessageId = sent.id;
    }
    await delivery.updateOne({ messageId: message.messageId }, { $set: { discordMessageId } });
    return discordMessageId;
}

async function alreadyPosted(client: Client, message: OutgoingMessage, since: Date) {
    const channel = (await client.channels.fetch(message.channelId)) as TextChannel;
    const after = SnowflakeUtil.generate({ timestamp: since.getTime() - 5000 }).toString();
    const recent = await channel.messages.fetch({ after, limit: 100 });
    return recent.find((m) => m.webhookId === message.webhookId && m.content === message.content)?.id;
}
