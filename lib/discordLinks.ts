import mongoose from "mongoose";
import type { Client } from "discord.js";

/** The avatar of the Discord account a dashboard user linked with /verify (read only). */
export default {
    async avatarOf(client: Client, userId: number) {
        const link = await mongoose.connection.collection("discord_users").findOne({ freyr_id: String(userId) });
        if (!link || !/^\d+$/.test(link.discord_user_id ?? "")) return undefined;
        const user = await client.users.fetch(link.discord_user_id).catch(() => null);
        return user?.displayAvatarURL({ extension: "png", size: 128 });
    },
};
