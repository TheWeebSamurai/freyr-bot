import { Events, Message } from "discord.js";
import { relay } from "../lib/relay";

export default {
    name: Events.MessageCreate,
    on: true,
    async execute(message: Message) {
        await relay(message);
    },
};
