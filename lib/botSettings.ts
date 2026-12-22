import botSettings, { IBotSettings } from "../models/botSettings";
import config from "../settings";

export async function getBotSettings(): Promise<IBotSettings> {
    const found = await botSettings.findOne({ guildId: config.guildId }).lean();
    return found ?? { guildId: config.guildId, staff: [], reportStaff: [] };
}
