import chalk from 'chalk'
import {Client, Events, GatewayIntentBits, Collection, MessageFlags, Partials} from 'discord.js'
import config from "./settings";
const { token } = config;
import fs from 'fs'
import path from 'path'
import { redis } from './redis.ts'
import './server.ts'
import { useClient } from './lib/transcriptAccess'
import { startRetention } from './lib/retention'
import { startInternalApi } from './lib/internalApi.ts'
import './handlers/handleExpired.ts'
import { WebhookClient } from 'discord.js';

// The status webhook is optional (staging runs without it).
export const hook = config.webhook_url ? new WebhookClient({url: config.webhook_url}) : { send: async (_message: { content: string }) => {} }


import mongoose from "mongoose";
import { startWebsiteMonitor } from './scan.ts';

async function connectDB() {
    try {
        await mongoose.connect(config.mongoose_url);

        console.log("Connected to MongoDB!");
    } catch (error) {
        console.error("MongoDB connection error:", error);
    }
}

connectDB();
const client = new Client({intents: [GatewayIntentBits.Guilds, GatewayIntentBits.MessageContent, GatewayIntentBits.GuildMessages, GatewayIntentBits.DirectMessages], partials: [Partials.Message]}) // partials: hear about deletes of messages sent before a restart
// client.once('clientReady', (ready) => {
//     console.log(chalk.green(`Logged in as ${ready.user.username}`))


client.redis = redis

client.commands = new Collection()

const folderPath = path.join(__dirname, 'slash_commands')
const commandFolder = fs.readdirSync(folderPath)
for(const folder of commandFolder) {
    const commandPath  = path.join(folderPath, folder)
    const commandFile = fs.readdirSync(commandPath).filter((file) => file.endsWith('.ts'))
    for(const file of commandFile) {
        const filePath = path.join(commandPath, file)
        const command = require(filePath)
        const cmd = command.default ?? command;
        if('data' in cmd && 'execute' in cmd) {
            client.commands.set(cmd.data.name, cmd)
            // console.log(chalk.green(`[SLASH-COMMAND]Slash command ${cmd.data.name} Loaded`));
        console.log(`${chalk.blue("[SLASH-COMMANDS]")} ${chalk.green(`${cmd.data.name} Loaded!`)}`)

        } else {
            console.log(chalk.red("[WARNING]") + chalk.yellow(`The slash command ${command} doesnt have a data or an execute property`))
        }
    }
}

const eventsPath = path.join(__dirname, 'events')
const eventFiles = fs.readdirSync(eventsPath).filter((file) => file.endsWith('.ts'))

for(const file of eventFiles) {
    const filePath = path.join(eventsPath, file)
    const evnt = require(filePath)
    const event = evnt.default ?? evnt

    if(event.once) {
        client.once(event.name, (...args) => event.execute(...args))
    }
    if(event.on) {
        client.on(event.name, (...args: any[]) => {
            if (config.only_guild && (args[0]?.guildId ?? args[0]?.guild?.id) !== config.guildId) return;
            return event.execute(...args);
        });
    }
}

client.message_commands = new Collection()

const msgCommandPath = path.join(__dirname, "message_commands")
const msg_command_folder = fs.readdirSync(msgCommandPath)
for(const folder of msg_command_folder) {
    const commandPath = path.join(msgCommandPath, folder)
    const commandFile = fs.readdirSync(commandPath).filter((file) => file.endsWith('ts'))
    for(const file of commandFile) {
        const filePath = path.join(commandPath, file)
        const command = require(filePath)
        const cmd = command.default ?? command;
        if('name' in cmd && 'execute' in cmd) {
            client.message_commands.set(cmd.name, cmd)
            // console.log(chalk.green(`[PREFIX-COMMAND] Loaded ${cmd.name}`));
            console.log(`${chalk.blue("PREFIXED-COMMANd]")} ${chalk.green(`${cmd.name} Loaded!`)}`)

        } else {
            console.log(chalk.red(`[WARNING] prefixed command ${file} missing name or execute.`));
        }
    }   
}

client.no_pref_commands = new Collection()
const npr_comm_path = path.join(__dirname, "no_pref_commands")
const noPrefFiles = fs.readdirSync(npr_comm_path).filter((file) => file.endsWith('.ts'))
for(const file of noPrefFiles) {
    const commandPath = path.join(npr_comm_path, file)
    const command = require(commandPath)
    const cmd = command.default ?? command;
    if('name' in cmd && 'execute' in cmd) {
        client.no_pref_commands.set(cmd.name, cmd)
        // console.log(chalk.green(`[NO-PREFIX] Loaded ${cmd.name}`));
        console.log(`${chalk.blue("[NO-PREFIX]")} ${chalk.green(`${cmd.name} Loaded!`)}`)
    } else {
        console.log(chalk.red(`[WARNING] No-prefix command ${file} missing name or execute.`));
    }
}

export default client;

if (config.site_monitor) startWebsiteMonitor(client)
useClient(client)
startInternalApi(client)
startRetention()

client.login(config.main_bot ? config.token : config.beta_token);


process.on("unhandledRejection", (reason, promise) => {
    console.error("Unhandled Rejection at:", promise);
    hook.send({content: `Unhandled Rejection! ${promise}`})
    console.error(reason);
});

process.on("uncaughtException", (error) => {
    console.error("Uncaught Exception:", error);
    hook.send({content: `Unhandled Rejection! ${error}`})

});

process.on("uncaughtExceptionMonitor", (error) => {
    console.error("Uncaught Exception (monitor):", error);
    hook.send({content: `Unhandled Rejection! ${error}`})

});