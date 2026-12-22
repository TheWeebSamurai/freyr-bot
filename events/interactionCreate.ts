import config from "../settings";

const { Events, MessageFlags } = require('discord.js');

export default {
	name: Events.InteractionCreate,
    on: true,
	async execute(interaction) {
		if (!interaction.isChatInputCommand()) return;

		const command = interaction.client.commands.get(interaction.commandName);

		if (!command) {
			console.error(`No command matching ${interaction.commandName} was found.`);
			return;
		}

		try {
			if(config.maintainenace) {
				if(config.testers.includes(interaction.user.id)) {
					await command.execute(interaction);
				} else {
					interaction.reply({
						content: '⚠️ The bot is currently under maintenance. Please try again later.',
						flags: MessageFlags.Ephemeral,
					});
				}
			} else {
				await command.execute(interaction);
			}
		} catch (error) {
			console.error(error);
			if (interaction.replied || interaction.deferred) {
				await interaction.followUp({
					content: 'There was an error while executing this command!',
					flags: MessageFlags.Ephemeral,
				});
			} else {
				await interaction.reply({
					content: 'There was an error while executing this command!',
					flags: MessageFlags.Ephemeral,
				});
			}
		}
	},
};