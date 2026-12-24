import { Schema, model } from "mongoose";

/** The bot's own note of which dashboard messages it has posted, so none is posted twice. */
const schema = new Schema(
    { messageId: { type: String, required: true, unique: true }, discordMessageId: String },
    { timestamps: { createdAt: true, updatedAt: false } },
);
schema.index({ createdAt: 1 }, { expireAfterSeconds: 7 * 24 * 60 * 60 });

export default model<{ messageId: string; discordMessageId?: string; createdAt: Date }>("TicketDelivery", schema, "ticket_deliveries");
