import chalk from "chalk";
import { Client, Events } from "discord.js";
import { hook } from "..";
import config from "../settings";

export default {
    name: Events.ClientReady,
    once: true,
    execute(client: Client) {
        console.log(chalk.green(`[READY] Bot has logged in as ${client.user?.username}`))
        const guild = client.guilds.cache.get(config.guildId)
        console.log(chalk.green(`[READY] Test server: ${guild ? `${guild.name} (${guild.memberCount} members)` : "GUILDID is not a server this bot is in"}; in ${client.guilds.cache.size} server(s)`))
        hook.send({content: "FreyrBOT has started, Please delete this message!"})
    }
}