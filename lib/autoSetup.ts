/**
 * `/setup all`: makes whatever the ticket system still lacks and remembers the ids. Anything already set up and still
 * there is kept, so running it again is harmless and repairs what was deleted.
 */
import { ChannelType, Guild, OverwriteType, PermissionFlagsBits as P, TextChannel } from "discord.js";
import type { IBotSettings, IStaff } from "../models/botSettings";
import { ticketPanel } from "./ticketPanel";

const READ = [P.ViewChannel, P.ReadMessageHistory];
const TALK = [...READ, P.SendMessages, P.AttachFiles, P.EmbedLinks, P.AddReactions];

/** What the bot's role must have, or Discord refuses part of the way through. */
export const NEEDED = {
    "Manage Channels": P.ManageChannels, "Manage Roles": P.ManageRoles, "Manage Webhooks": P.ManageWebhooks, "View Channels": P.ViewChannel,
    "Send Messages": P.SendMessages, "Read Message History": P.ReadMessageHistory, "Attach Files": P.AttachFiles, "Embed Links": P.EmbedLinks, "Add Reactions": P.AddReactions,
};

export async function setupTickets(guild: Guild, botId: string, current: IBotSettings, save: (change: Partial<IBotSettings>) => Promise<unknown>) {
    const made: string[] = [];
    const settings = { ...current };
    // Saved after every step: if one fails, running the command again carries on instead of making a second copy.
    const keep = async (change: Partial<IBotSettings>) => {
        Object.assign(settings, change);
        await save(change);
    };

    const roles = await guild.roles.fetch();
    for (const [field, name] of [["staff", "Ticket staff"], ["reportStaff", "Report staff"]] as const) {
        const list: IStaff[] = settings[field].filter((s) => s.kind === "user" || roles.has(s.id));
        if (!list.length) {
            const role = roles.find((r) => r.name === name) ?? (await guild.roles.create({ name, permissions: [] }));
            list.push({ id: role.id, kind: "role" });
            made.push(`role <@&${role.id}>`);
        }
        await keep({ [field]: list });
    }

    const channels = await guild.channels.fetch();
    const hidden = { id: guild.id, type: OverwriteType.Role, deny: [P.ViewChannel] }; // the @everyone role has the server's id
    const readOnly = { id: guild.id, type: OverwriteType.Role, allow: READ, deny: [P.SendMessages] };
    const bot = { id: botId, type: OverwriteType.Member, allow: [...TALK, P.ManageChannels, P.ManageWebhooks] };
    const staffed = (list: IStaff[], allow = TALK) => list.map((s) => ({ id: s.id, type: s.kind === "role" ? OverwriteType.Role : OverwriteType.Member, allow }));

    type Field = "ticketCategoryId" | "reportCategoryId" | "supportCategoryId" | "panelChannelId" | "issueChannelId" | "logChannelId";
    const ensure = async (field: Field, options: Parameters<Guild["channels"]["create"]>[0]) => {
        const id = settings[field];
        if (id && channels.has(id)) return id;
        const channel = await guild.channels.create(options);
        await keep({ [field]: channel.id });
        made.push(options.type === ChannelType.GuildCategory ? `category **${options.name}**` : `channel <#${channel.id}>`);
        return channel.id;
    };

    await ensure("ticketCategoryId", { name: "Tickets", type: ChannelType.GuildCategory, permissionOverwrites: [hidden, bot, ...staffed(settings.staff)] });
    await ensure("reportCategoryId", { name: "Reports", type: ChannelType.GuildCategory, permissionOverwrites: [hidden, bot, ...staffed(settings.reportStaff)] });
    const parent = await ensure("supportCategoryId", { name: "Support", type: ChannelType.GuildCategory });
    const panelChannelId = await ensure("panelChannelId", { name: "open-a-ticket", type: ChannelType.GuildText, parent, permissionOverwrites: [readOnly, bot] });
    await ensure("issueChannelId", { name: "status-updates", type: ChannelType.GuildText, parent, permissionOverwrites: [readOnly, bot] });
    await ensure("logChannelId", { name: "ticket-logs", type: ChannelType.GuildText, parent, permissionOverwrites: [hidden, bot, ...staffed(settings.staff, READ)] });

    const panel = (await guild.channels.fetch(panelChannelId)) as TextChannel;
    const posted = settings.panelMessageId ? await panel.messages.fetch(settings.panelMessageId).catch(() => null) : null;
    if (!posted) {
        const message = await panel.send(ticketPanel());
        await keep({ panelMessageId: message.id });
        made.push("the Create Ticket message");
    }
    return { made, settings };
}
