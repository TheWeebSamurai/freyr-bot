import { ChatInputCommandInteraction, MessageFlags, SlashCommandBuilder } from "discord.js";
import config from "../../settings";
import { callBackend } from "../../lib/backendLink";

export default {
    data: new SlashCommandBuilder()
        .setName("ticket-open")
        .setDescription("[FreyrAds admins] Open a ticket for a user, even past their limit")
        .addUserOption((o) => o.setName("user").setDescription("Who the ticket is for").setRequired(true))
        .addStringOption((o) => o.setName("type").setDescription("What it is about").setRequired(true).addChoices({ name: "Help", value: "help" }, { name: "Bug", value: "bug" }, { name: "Report", value: "report" }))
        .addStringOption((o) => o.setName("title").setDescription("Short title").setMaxLength(100).setRequired(true))
        .addStringOption((o) => o.setName("description").setDescription("What the ticket is for").setMaxLength(1000).setRequired(true)),
    async execute(interaction: ChatInputCommandInteraction) {
        if (interaction.guildId !== config.guildId) return interaction.reply({ content: "❌ You can't use this command here.", flags: MessageFlags.Ephemeral });
        await interaction.deferReply({ flags: MessageFlags.Ephemeral });
        const user = interaction.options.getUser("user", true);
        // The dashboard decides whether the caller is a FreyrAds admin; Discord roles don't count here.
        const { status, data } = await callBackend("/internal/tickets/open-for", {
            adminDiscordId: interaction.user.id,
            discordUserId: user.id,
            type: interaction.options.getString("type", true),
            title: interaction.options.getString("title", true),
            description: interaction.options.getString("description", true),
        });

        const say = (content: string) => interaction.editReply({ content, allowedMentions: { parse: [] } });
        if (status === 201) return say(data.channelId ? `🎟️ Opened <#${data.channelId}> for <@${user.id}>.` : "🎟️ Ticket saved, but I couldn't make its channel. Check the categories with /setup.");
        if (data?.error === "not_admin") return say("❌ Only FreyrAds admins can do this. Link your admin account with `/verify`.");
        if (data?.error === "not_verified") return say(`❌ <@${user.id}> hasn't linked a FreyrAds account. Ask them to run \`/verify\` first.`);
        if (data?.error === "banned") return say("❌ That FreyrAds account is banned.");
        if (data?.error === "limit") return say("❌ That user already has too many open tickets.");
        return say("❌ The dashboard can't be reached right now. Please try again in a minute.");
    },
};
