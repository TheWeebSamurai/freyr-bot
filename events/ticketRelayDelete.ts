import { Events, Message, PartialMessage } from "discord.js";
import { callBackend } from "../lib/backendLink";
import { isTicketChannel } from "../lib/relay";

export default {
    name: Events.MessageDelete,
    on: true,
    async execute(message: Message | PartialMessage) {
        if (!isTicketChannel(message.channel)) return;
        await callBackend("/internal/tickets/messages/delete", { discordMessageId: message.id });
    },
};
