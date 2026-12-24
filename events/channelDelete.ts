import { Events, GuildChannel } from "discord.js";
import { callBackend } from "../lib/backendLink";

// A ticket channel deleted by hand must not keep counting against the user's open-ticket limit.
export default {
    name: Events.ChannelDelete,
    on: true,
    async execute(channel: GuildChannel) {
        if (!channel.name?.startsWith("ticket-")) return;
        await callBackend("/internal/tickets/close", { channelId: channel.id, reason: "Channel deleted" });
    },
};
