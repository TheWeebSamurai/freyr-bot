import { Events, Message, PartialMessage } from "discord.js";
import { callBackend } from "../lib/backendLink";
import { isTicketChannel, textOf } from "../lib/relay";

export default {
    name: Events.MessageUpdate,
    on: true,
    async execute(_before: Message | PartialMessage, after: Message) {
        if (!isTicketChannel(after.channel) || after.author?.bot || after.webhookId) return;
        await callBackend("/internal/tickets/messages/edit", { discordMessageId: after.id, content: textOf(after) });
    },
};
