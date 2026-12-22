import { Message, PermissionFlagsBits, TextChannel } from "discord.js"
import { closeTicket } from "../handlers/closeTicket"

export default {
    name: "tfclose",
    async execute(message: Message, args: any[]) {
        if(!message.member?.permissions.has(PermissionFlagsBits.ManageChannels)) return;
        const channel = message.channel as TextChannel
        if(!channel.name.startsWith("ticket-")) return;

        if(!(await closeTicket(channel, args.join(" ") || "NO REASON PROVIDED"))) return

        await message.reply("🎫 CLOSING TICKET")
        setTimeout(() => channel.delete().catch(() => {}), 1500);
    }
}
