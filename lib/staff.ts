import { GuildMember, PermissionFlagsBits, TextChannel } from "discord.js";
import config from "../settings";
import { getBotSettings } from "./botSettings";
import type { IStaff } from "../models/botSettings";

export const listed = (member: GuildMember, list: IStaff[]) => list.some((s) => (s.kind === "user" ? s.id === member.id : member.roles.cache.has(s.id)));
export const boss = (member: GuildMember) => member.permissions.has(PermissionFlagsBits.Administrator) || config.admin_user_ids.includes(member.id);

/** Staff for any kind of ticket (may fill in a support profile). */
export async function isAnyStaff(member: GuildMember) {
    const settings = await getBotSettings();
    return boss(member) || listed(member, settings.staff) || listed(member, settings.reportStaff);
}

/** Staff for this channel's kind of ticket: report tickets only accept report staff. */
export async function isStaffHere(member: GuildMember, channel: TextChannel) {
    const settings = await getBotSettings();
    return boss(member) || listed(member, channel.parentId === settings.reportCategoryId ? settings.reportStaff : settings.staff);
}
