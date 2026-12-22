import { ChatInputCommandInteraction, GuildMember, MessageFlags, SlashCommandBuilder } from "discord.js";
import { isAnyStaff } from "../../lib/staff";
import { callBackend } from "../../lib/backendLink";
import { profileModal } from "../../handlers/profileModal";

export default {
    data: new SlashCommandBuilder().setName("support-profile").setDescription("Set the name and role users see when you help them"),
    async execute(interaction: ChatInputCommandInteraction) {
        const refuse = (content: string) => interaction.reply({ content, flags: MessageFlags.Ephemeral });
        if (!interaction.inGuild() || !(await isAnyStaff(interaction.member as GuildMember))) return refuse("❌ Only support staff can set a support profile.");

        // Discord gives three seconds to open a form, and it cannot be opened after a delayed reply.
        const { status, data } = await callBackend("/internal/tickets/agents/get", { discordUserId: interaction.user.id }, 2000);
        if (status !== 200) return refuse("❌ The dashboard can't be reached right now. Please try again in a minute.");
        await interaction.showModal(profileModal(data.profile));
    },
};
