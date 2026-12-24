import { LabelBuilder, MessageFlags, ModalBuilder, ModalSubmitInteraction, StringSelectMenuBuilder, StringSelectMenuOptionBuilder, TextInputBuilder, TextInputStyle } from "discord.js";
import { callBackend } from "../lib/backendLink";

export const ROLES = ["Support Agent", "Moderator", "Administrator", "Developer"];
const OTHER = "Other";

export interface Profile {
    realName: string;
    role: string;
    about: string;
}

/** The form, filled in with what was saved before. */
export function profileModal(saved: Profile | null) {
    const custom = saved && !ROLES.includes(saved.role) ? saved.role : "";
    const selected = custom ? OTHER : saved?.role;

    const name = new TextInputBuilder().setCustomId("real_name").setStyle(TextInputStyle.Short).setMaxLength(60);
    const role = new StringSelectMenuBuilder()
        .setCustomId("role")
        .setRequired(true)
        .addOptions([...ROLES, OTHER].map((r) => new StringSelectMenuOptionBuilder().setLabel(r).setValue(r).setDefault(r === selected)));
    const other = new TextInputBuilder().setCustomId("custom_role").setStyle(TextInputStyle.Short).setMaxLength(40).setRequired(false);
    const about = new TextInputBuilder().setCustomId("about").setStyle(TextInputStyle.Paragraph).setMaxLength(200).setRequired(false);
    if (saved?.realName) name.setValue(saved.realName);
    if (custom) other.setValue(custom);
    if (saved?.about) about.setValue(saved.about);

    return new ModalBuilder()
        .setCustomId("support_profile_modal")
        .setTitle("Your support profile")
        .addLabelComponents(
            new LabelBuilder().setLabel("Your real name").setTextInputComponent(name),
            new LabelBuilder().setLabel("Role").setStringSelectMenuComponent(role),
            new LabelBuilder().setLabel("Your own role").setDescription("Only if you picked Other").setTextInputComponent(other),
            new LabelBuilder().setLabel("About you").setDescription("Shown to users, for example what you help with").setTextInputComponent(about),
        );
}

export async function saveProfile(interaction: ModalSubmitInteraction) {
    await interaction.deferReply({ flags: MessageFlags.Ephemeral });
    const picked = interaction.fields.getStringSelectValues("role")[0];
    const role = picked === OTHER ? interaction.fields.getTextInputValue("custom_role").trim() : picked;
    if (!role) return interaction.editReply("❌ You picked Other: run the command again and type your role.");

    const { status } = await callBackend("/internal/tickets/agents/save", {
        discordUserId: interaction.user.id,
        realName: interaction.fields.getTextInputValue("real_name"),
        role,
        about: interaction.fields.getTextInputValue("about"),
    });
    return interaction.editReply(status === 200 ? "✅ Saved. Users now see this on their tickets." : "❌ Couldn't save that. Please try again.");
}
