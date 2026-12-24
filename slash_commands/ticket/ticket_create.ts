import { ChatInputCommandInteraction, MessageFlags, PermissionFlagsBits, SlashCommandBuilder, TextChannel } from "discord.js";
import { ticketPanel } from "../../lib/ticketPanel";

export default {
    data: new SlashCommandBuilder().setName("ticket_create").setDescription("Create the initial ticket! [FOR ADMINS]").setDefaultMemberPermissions(PermissionFlagsBits.ManageChannels),
    async execute(interaction: ChatInputCommandInteraction) {
        await (interaction.channel as TextChannel).send(ticketPanel());
        await interaction.reply({ content: "✅ Posted.", flags: MessageFlags.Ephemeral }); // without a reply Discord shows the command as failed
    },
};
