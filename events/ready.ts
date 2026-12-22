import chalk from "chalk";
import { Client, Events } from "discord.js";
import { hook } from "..";
import config from "../settings";
import { catchUp } from "../lib/relay";

export default {
    name: Events.ClientReady,
    once: true,
    execute(client: Client) {
        console.log(chalk.green(`[READY] Bot has logged in as ${client.user?.username}`))
        const guild = client.guilds.cache.get(config.guildId)
        console.log(chalk.green(`[READY] Test server: ${guild ? `${guild.name} (${guild.memberCount} members)` : "GUILDID is not a server this bot is in"}; in ${client.guilds.cache.size} server(s)`))
        const sync = () => catchUp(client).catch((e) => console.error("[TICKETS] catch-up failed:", e.message))
        sync()
        setInterval(sync, 2 * 60 * 1000)
        hook.send({content: "FreyrBOT has started, Please delete this message!"})
    }
}