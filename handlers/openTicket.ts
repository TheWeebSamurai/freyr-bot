import { LabelBuilder, MessageFlags, ModalBuilder, ModalSubmitInteraction, StringSelectMenuBuilder, StringSelectMenuOptionBuilder, TextInputBuilder, TextInputStyle } from "discord.js";
import { callBackend } from "../lib/backendLink";

export function newTicketModal() {
    const type = new StringSelectMenuBuilder()
        .setCustomId("ticket_type")
        .setRequired(true)
        .addOptions(
            new StringSelectMenuOptionBuilder().setLabel("Help").setValue("help"),
            new StringSelectMenuOptionBuilder().setLabel("Bug").setValue("bug"),
            new StringSelectMenuOptionBuilder().setLabel("Report").setDescription("Seen only by senior staff").setValue("report"),
        );
    const title = new TextInputBuilder().setCustomId("ticket_title").setStyle(TextInputStyle.Short).setMaxLength(100).setPlaceholder("Short title for your issue");
    const description = new TextInputBuilder().setCustomId("ticket_description").setStyle(TextInputStyle.Paragraph).setMaxLength(1000).setPlaceholder("Explain the issue in detail");

    return new ModalBuilder()
        .setCustomId("custom_ticket_modal")
        .setTitle("Create New Ticket!")
        .addLabelComponents(
            new LabelBuilder().setLabel("What is this about?").setStringSelectMenuComponent(type),
            new LabelBuilder().setLabel("Ticket Title").setTextInputComponent(title),
            new LabelBuilder().setLabel("Describe Your Issue").setTextInputComponent(description),
        );
}

/** The dashboard creates the ticket (and checks /verify and the limit), then asks the bot for the channel. */
export async function openTicket(interaction: ModalSubmitInteraction) {
    await interaction.deferReply({ flags: MessageFlags.Ephemeral });
    const { status, data } = await callBackend("/internal/tickets", {
        discordUserId: interaction.user.id,
        type: interaction.fields.getStringSelectValues("ticket_type")[0],
        title: interaction.fields.getTextInputValue("ticket_title"),
        description: interaction.fields.getTextInputValue("ticket_description"),
    });

    if (status === 201) {
        return interaction.editReply(data.channelId ? `🎟️ Ticket created! Head over to <#${data.channelId}>` : "🎟️ Ticket saved, but I couldn't make its channel. Staff need to check my permissions.");
    }
    if (data?.error === "not_verified") return interaction.editReply("🔗 Link your account first: get a code from **Settings** on the FreyrAds dashboard, then run `/verify`.");
    if (data?.error === "limit") return interaction.editReply(`⚠️ You already have ${data.limit} open tickets. Close one before opening another.`);
    if (data?.error === "banned") return interaction.editReply("❌ Your FreyrAds account can't open tickets.");
    return interaction.editReply("❌ The ticket system can't be reached right now. Please try again in a minute.");
}
