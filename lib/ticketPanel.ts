/** The "Create Ticket" message users press to open a ticket. */
import { ActionRowBuilder, ButtonBuilder, ButtonStyle, EmbedBuilder } from "discord.js";

const ICON = "https://freyrads.xyz/assets/fav-BXx-N2um.png";

export function ticketPanel() {
    const embed = new EmbedBuilder()
        .setColor("#2F3136")
        .setTitle("🎟️ Create a Support Ticket")
        .setDescription("Need help? We're here for you!\n\nClick the button below to open a new ticket. Our support team will respond as soon as possible.\n\n📌 **Please do not open multiple tickets.**")
        .setThumbnail(ICON)
        .setFooter({ text: "Support Ticket System", iconURL: ICON });
    const row = new ActionRowBuilder<ButtonBuilder>().addComponents(
        new ButtonBuilder().setCustomId("create_ticket_button").setLabel("Create Ticket").setEmoji("🎫").setStyle(ButtonStyle.Primary),
    );
    return { embeds: [embed], components: [row] };
}
