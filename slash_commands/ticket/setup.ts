import { ChannelType, ChatInputCommandInteraction, MessageFlags, Role, SlashCommandBuilder, SlashCommandSubcommandBuilder } from "discord.js";
import config from "../../settings";
import botSettings, { IStaff } from "../../models/botSettings";
import { getBotSettings } from "../../lib/botSettings";

const CHANNELS = {
    "tickets-category": { field: "ticketCategoryId", type: ChannelType.GuildCategory, about: "Category for help and bug tickets" },
    "reports-category": { field: "reportCategoryId", type: ChannelType.GuildCategory, about: "Category for report tickets" },
    "log-channel": { field: "logChannelId", type: ChannelType.GuildText, about: "Where closed ticket transcripts go" },
    "issue-channel": { field: "issueChannelId", type: ChannelType.GuildText, about: "Where issue announcements go" },
} as const;

const staffOptions = (sub: SlashCommandSubcommandBuilder) =>
    sub
        .addMentionableOption((o) => o.setName("who").setDescription("A role or a person").setRequired(true))
        .addStringOption((o) =>
            o.setName("tickets").setDescription("Which tickets they handle").setRequired(true).addChoices({ name: "help and bug", value: "staff" }, { name: "report", value: "reportStaff" }),
        );

const data = new SlashCommandBuilder().setName("setup").setDescription("Set up the ticket system");
for (const [name, { type, about }] of Object.entries(CHANNELS)) {
    data.addSubcommand((s) => s.setName(name).setDescription(about).addChannelOption((o) => o.setName("channel").setDescription(about).addChannelTypes(type).setRequired(true)));
}
data.addSubcommand((s) => staffOptions(s.setName("staff-add").setDescription("Let a role or person handle tickets")));
data.addSubcommand((s) => staffOptions(s.setName("staff-remove").setDescription("Stop a role or person handling tickets")));
data.addSubcommand((s) => s.setName("show").setDescription("Show the current setup"));

export default {
    data,
    async execute(interaction: ChatInputCommandInteraction) {
        const reply = (content: string) => interaction.reply({ content, flags: MessageFlags.Ephemeral, allowedMentions: { parse: [] } });
        // Visible to everyone in the list of commands, usable only by the ids in ADMIN_USER_IDS.
        if (!config.admin_user_ids.includes(interaction.user.id) || interaction.guildId !== config.guildId) return reply("❌ You can't use this command.");

        const action = interaction.options.getSubcommand();
        const save = (change: object) => botSettings.updateOne({ guildId: config.guildId }, change, { upsert: true });

        if (action in CHANNELS) {
            const channel = interaction.options.getChannel("channel", true);
            await save({ $set: { [CHANNELS[action as keyof typeof CHANNELS].field]: channel.id } });
            return reply(`✅ ${action} set to <#${channel.id}>`);
        }

        if (action === "staff-add" || action === "staff-remove") {
            const who = interaction.options.getMentionable("who", true) as Role;
            const list = interaction.options.getString("tickets", true) as "staff" | "reportStaff";
            // The option accepts both; only roles are in the server's role list.
            const kind: IStaff["kind"] = interaction.guild!.roles.cache.has(who.id) ? "role" : "user";
            if (who.id === interaction.guildId) return reply("❌ @everyone can't be staff: tickets are private.");
            await save({ $pull: { [list]: { id: who.id } } });
            if (action === "staff-add") await save({ $push: { [list]: { id: who.id, kind } } });
            const mention = kind === "role" ? `<@&${who.id}>` : `<@${who.id}>`;
            return reply(`✅ ${mention} ${action === "staff-add" ? "now handles" : "no longer handles"} ${list === "staff" ? "help and bug" : "report"} tickets. Channels that already exist are not changed.`);
        }

        const settings = await getBotSettings();
        const channel = (id?: string) => (id ? `<#${id}>` : "not set");
        const people = (list: IStaff[]) => list.map((m) => (m.kind === "role" ? `<@&${m.id}>` : `<@${m.id}>`)).join(" ") || "nobody";
        return reply(
            [
                `Tickets category: ${channel(settings.ticketCategoryId)}`,
                `Reports category: ${channel(settings.reportCategoryId)}`,
                `Log channel: ${channel(settings.logChannelId)}`,
                `Issue channel: ${channel(settings.issueChannelId)}`,
                `Help and bug staff: ${people(settings.staff)}`,
                `Report staff: ${people(settings.reportStaff)}`,
            ].join("\n"),
        );
    },
};
