import { ActionRowBuilder, ButtonBuilder, ButtonStyle, ChannelType, Client, EmbedBuilder, OverwriteType, PermissionFlagsBits, TextChannel } from "discord.js";
import config from "../settings";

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

/** Report tickets never fall back to the ordinary staff roles: a reported staff member must not read the report. */
export const rolesFor = (type: NewTicket["type"]) => (type === "report" ? config.report_role_ids : config.staff_role_ids);
export const categoryFor = (type: NewTicket["type"]) => (type === "report" ? config.report_category_id : config.ticket_category_id);

/** Finds or makes the ticket's channel and its one webhook. The channel topic holds the ticket id, so repeating is safe. */
export async function provisionTicket(client: Client, ticket: NewTicket) {
    const guild = await client.guilds.fetch(config.guildId);
    const category = categoryFor(ticket.type);
    if (!category) throw new Error(`No category set for ${ticket.type} tickets`);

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
                ...rolesFor(ticket.type).map((id) => ({ id, type: OverwriteType.Role, allow: MEMBER })),
                ...(opener ? [{ id: opener.id, type: OverwriteType.Member, allow: MEMBER }] : []),
            ],
        });

        const embed = new EmbedBuilder()
            .setColor("#5865F2")
            .setAuthor({ name: `${ticket.type.toUpperCase()} ticket by ${ticket.openerName}`.slice(0, 256) })
            .setTitle(`🎫 ${ticket.title}`)
            .setDescription(`${ticket.description}\n\n**Staff will be with you shortly, please refrain from mass pinging**`);
        const close = new ActionRowBuilder<ButtonBuilder>().addComponents(
            new ButtonBuilder().setCustomId("ticket_close_button").setLabel("Close Ticket").setEmoji("🔒").setStyle(ButtonStyle.Danger),
        );
        const role = rolesFor(ticket.type)[0];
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
