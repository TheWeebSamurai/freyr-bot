/** Pure access rules for the transcript site. */

/** Where to go after signing in: only a transcript page on this site, whatever the link asked for. */
export const safeRedirect = (value: unknown) => (typeof value === "string" && /^\/render-transcript\/[\w-]+$/.test(value) ? value : "/");

export interface Reader {
    /** staff for help and bug tickets */
    staff: boolean;
    /** staff for report tickets */
    reportStaff: boolean;
}

/** The person who opened the ticket, or the staff who handle that kind of ticket. */
export const mayRead = (viewerId: string, ticket: { ticket_creator_id?: string; ticket_type?: string }, reader: Reader) =>
    viewerId === ticket.ticket_creator_id || (ticket.ticket_type === "report" ? reader.reportStaff : reader.staff);
