import {
    Interaction,
    TextChannel,
    ModalBuilder,
    TextInputBuilder,
    TextInputStyle,
    ActionRowBuilder,
    MessageFlags,
    Events,
} from "discord.js";
import issueModal from "../models/issueModel";
import { announceIssue, announceStatusChange } from "../handlers/issueHandler";
import issueModel from "../models/issueModel";
import { closeTicket } from "../handlers/closeTicket";
import { newTicketModal, openTicket } from "../handlers/openTicket";
import { saveProfile } from "../handlers/profileModal";

export default {
    name: Events.InteractionCreate,
    on: true,
    async execute(interaction: Interaction) {

        // ===============================
        // BUTTON HANDLING
        // ===============================
        if (interaction.isButton()) {

            // -----------------------------------------
            // CREATE TICKET BUTTON → OPEN MODAL
            // -----------------------------------------
            if (interaction.customId === "create_ticket_button") {
                return interaction.showModal(newTicketModal());
            }

            // -----------------------------------------
            // CLOSE TICKET BUTTON
            // -----------------------------------------
            if (interaction.customId === "ticket_close_button") {

                const closeModal = new ModalBuilder()
                    .setCustomId("close_ticket_modal")
                    .setTitle("Close Ticket");
            
                const reasonInput = new TextInputBuilder()
                    .setCustomId("ticket_close_reason")
                    .setLabel("Reason for Closing")
                    .setStyle(TextInputStyle.Paragraph)
                    .setPlaceholder("Please state the reason for closing this ticket")
                    .setRequired(true);
            
                const row = new ActionRowBuilder<TextInputBuilder>().addComponents(reasonInput);
                closeModal.addComponents(row);
            
                return interaction.showModal(closeModal);
            }

            if(interaction.customId.startsWith("inventory_")) {
                if (!interaction.isButton()) return;
                const command = await interaction.client.commands.get("inventory");
                await command.button_interaction(interaction, interaction.client);
            }
        }


        // ===============================
        // MODAL HANDLING
        // ===============================
        if (interaction.isModalSubmit()) {

            if (interaction.customId === "support_profile_modal") {
                await saveProfile(interaction);
            }

            if (interaction.customId === "custom_ticket_modal") {
                await openTicket(interaction);
            }

            if (interaction.customId === "close_ticket_modal") {

                const channel = interaction.channel as TextChannel;
                const reason = interaction.fields.getTextInputValue("ticket_close_reason") || "No Reason Provided";
                await interaction.deferReply({ flags: MessageFlags.Ephemeral });

                let closed: boolean;
                try {
                    closed = await closeTicket(channel, reason);
                } catch (err) {
                    console.error("[TICKETS] close failed:", err instanceof Error ? err.message : err);
                    return interaction.editReply("❌ The dashboard can't be reached right now. Please try again in a minute.");
                }
                if (!closed) return interaction.editReply("❌ No open ticket found.");

                await interaction.editReply(`🔒 Ticket closed.\n**Reason:** ${reason}`);
                setTimeout(() => channel.delete().catch(() => {}), 1500);
            }

            if(interaction.customId === "manual_issue_modal") {
                interaction.reply({content: "Issue has been added!", flags: MessageFlags.Ephemeral})
                const issue_title = interaction.fields.getTextInputValue("issueTitleInput")
                const issue_description = interaction.fields.getTextInputValue("issueDescInput")
                const issue_type = interaction.fields.getStringSelectValues("issueTypeList")
                
                console.log(issue_title, issue_description, issue_type[0].toUpperCase())

                let issue_created = await issueModal.create({
                    issue_title,
                    issue_description,
                    issue_severity: issue_type[0].toUpperCase() as "SIMPLE" | "MODERATE" | "HEAVY" | "EXTREME",
                    issue_author: interaction.user.username
                })
                await announceIssue(issue_created.issue_id, interaction.client)
            }

            if (interaction.customId.startsWith("change_status_modal")) {
                const [, issue_id] = interaction.customId.split(":");
            
                const newTitle = interaction.fields.getTextInputValue("issue_status_title");
                const newDesc = interaction.fields.getTextInputValue("issue_status_desc");
            
                const issue = await issueModel.findOne({ issue_id });
            
                if (!issue) {
                    return interaction.reply({
                        content: "Something went wrong!",
                        flags: MessageFlags.Ephemeral
                    });
                }
        
                await announceStatusChange(
                    issue.issue_id,
                    issue.current_status,
                    interaction.client,
                    {
                        newTitle: newTitle.trim() || null,
                        newDesc:  newDesc.trim() || null
                    }
                );
            
                return interaction.reply({
                    content: "Follow-up sent for this issue.",
                    flags: MessageFlags.Ephemeral
                });
            }
            
            
        }

        /// AUTOCOMPLETE HANDLING

        if(interaction.isAutocomplete()) {
            const command = interaction.client.commands.get(interaction.commandName)

            try {
                await command.autocomplete(interaction)
            } catch(err) {
                console.log(err)

            }
        }

    }
};
