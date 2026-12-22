import { ActionRowBuilder, ButtonBuilder, ButtonStyle, ChannelType, Client, EmbedBuilder, OverwriteType, PermissionFlagsBits, TextChannel } from "discord.js";
import config from "../settings";
import { getBotSettings } from "./botSettings";

export interface NewTicket {
    ticketId: string;
    type: "bug" | "help" | "report";
    title: string;
    description: string;
    openerName: string;
    discordUserId?: string;
}

const MEMBER = [PermissionFlagsBits.ViewChannel, PermissionFlagsBits.SendMessages, PermissionFlagsBits.ReadMessageHistory, PermissionFlagsBits.AttachFiles, PermissionFlagsBits.AddReactions];
const WEBHOOK_NAME = "FreyrAds tickets";
const COLOURS = { help: 0x5865f2, bug: 0xe67e22, report: 0xe74c3c } as const;

/** Finds or makes the ticket's channel and its one webhook. The channel topic holds the ticket id, so repeating is safe. */
export async function provisionTicket(client: Client, ticket: NewTicket) {
    const guild = await client.guilds.fetch(config.guildId);
    // Report tickets never fall back to the ordinary staff: a reported staff member must not read the report.
    const settings = await getBotSettings();
    const report = ticket.type === "report";
    const category = report ? settings.reportCategoryId : settings.ticketCategoryId;
    const staff = report ? settings.reportStaff : settings.staff;
    if (!category) throw new Error(`No category set for ${ticket.type} tickets: run /setup`);

    const topic = `ticket:${ticket.ticketId}`;
    const channels = await guild.channels.fetch();
    let channel = channels.find((c) => c?.type === ChannelType.GuildText && c.topic === topic) as TextChannel | undefined;

    if (!channel) {
        const opener = ticket.discordUserId ? await guild.members.fetch(ticket.discordUserId).catch(() => null) : null;
        channel = await guild.channels.create({
            name: `ticket-${ticket.type}-${ticket.ticketId.slice(-6)}`,
            type: ChannelType.GuildText,
            parent: category,
            topic,
            permissionOverwrites: [
                { id: guild.roles.everyone.id, type: OverwriteType.Role, deny: [PermissionFlagsBits.ViewChannel] },
                { id: client.user!.id, type: OverwriteType.Member, allow: [...MEMBER, PermissionFlagsBits.ManageChannels, PermissionFlagsBits.ManageWebhooks] },
                ...staff
                    .filter((s) => s.id !== opener?.id)
                    .map((s) => ({ id: s.id, type: s.kind === "role" ? OverwriteType.Role : OverwriteType.Member, allow: MEMBER })),
                ...(opener ? [{ id: opener.id, type: OverwriteType.Member, allow: MEMBER }] : []),
            ],
        });

        const embed = new EmbedBuilder()
            .setColor(COLOURS[ticket.type])
            .setTitle(`🎫 ${ticket.title}`)
            .setDescription(ticket.description)
            .addFields({ name: "Type", value: ticket.type[0].toUpperCase() + ticket.type.slice(1), inline: true }, { name: "Opened by", value: opener ? `<@${opener.id}>` : ticket.openerName, inline: true })
            .setFooter({ text: "Staff will be with you shortly. Please don't mass ping. Replies here show on the dashboard." })
            .setTimestamp();
        const close = new ActionRowBuilder<ButtonBuilder>().addComponents(
            new ButtonBuilder().setCustomId("ticket_close_button").setLabel("Close Ticket").setEmoji("🔒").setStyle(ButtonStyle.Danger),
        );
        const role = staff.find((s) => s.kind === "role")?.id;
        const ping = [opener ? `<@${opener.id}>` : "", role ? `<@&${role}>` : ""].join(" ").trim();
        // The title and description are user text: only the two ids above may ping.
        await channel.send({
            content: ping || undefined,
            embeds: [embed],
            components: [close],
            allowedMentions: { users: opener ? [opener.id] : [], roles: role ? [role] : [] },
        });
    }

    const hooks = await channel.fetchWebhooks();
    const webhook = hooks.find((h) => h.owner?.id === client.user!.id && h.token) ?? (await channel.createWebhook({ name: WEBHOOK_NAME }));
    return { channelId: channel.id, webhookId: webhook.id, webhookToken: webhook.token! };
}
