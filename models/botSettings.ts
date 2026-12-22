import { Schema, model } from "mongoose";

export interface IStaff {
    id: string;
    kind: "role" | "user";
}

export interface IBotSettings {
    guildId: string;
    ticketCategoryId?: string;
    reportCategoryId?: string;
    logChannelId?: string;
    issueChannelId?: string;
    staff: IStaff[];
    reportStaff: IStaff[];
}

const member = new Schema<IStaff>({ id: { type: String, required: true }, kind: { type: String, enum: ["role", "user"], required: true } }, { _id: false });

/** Set with /setup; one document per server. */
const schema = new Schema<IBotSettings>({
    guildId: { type: String, required: true, unique: true },
    ticketCategoryId: String,
    reportCategoryId: String,
    logChannelId: String,
    issueChannelId: String,
    staff: { type: [member], default: [] },
    reportStaff: { type: [member], default: [] },
});

export default model<IBotSettings>("BotSettings", schema, "bot_settings");
