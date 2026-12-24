import { test } from "node:test";
import assert from "node:assert/strict";
import { ChannelType, PermissionFlagsBits as P } from "discord.js";
import { setupTickets } from "../lib/autoSetup";
import type { IBotSettings } from "../models/botSettings";

/** Just enough of a Discord server to run the setup against. */
function server() {
    let n = 0;
    const channels = new Map<string, any>();
    const roles = new Map<string, any>();
    const sent: any[] = [];
    const channel = (options: any) => {
        const messages = new Map<string, any>();
        const made = { id: `c${++n}`, ...options, send: async (m: any) => { const msg = { id: `m${++n}`, ...m }; messages.set(msg.id, msg); sent.push(msg); return msg; }, messages: { fetch: async (id: string) => messages.get(id) ?? Promise.reject(new Error("gone")) } };
        channels.set(made.id, made);
        return made;
    };
    const guild: any = {
        id: "guild",
        roles: { fetch: async () => Object.assign(new Map(roles), { find: (f: any) => [...roles.values()].find(f) }), create: async (o: any) => { const r = { id: `r${++n}`, ...o }; roles.set(r.id, r); return r; } },
        channels: { fetch: async (id?: string) => (id ? channels.get(id) : new Map(channels)), create: async (o: any) => channel(o) },
    };
    return { guild, channels, roles, sent };
}

const empty = (): IBotSettings => ({ guildId: "guild", staff: [], reportStaff: [] });

test("one run makes everything, a second makes nothing, and a deleted channel comes back", async () => {
    const { guild, channels, roles, sent } = server();
    let stored = empty();
    const run = () => setupTickets(guild, "bot", stored, async (change) => void (stored = { ...stored, ...change }));

    await run();
    assert.equal(roles.size, 2);
    assert.equal(channels.size, 6);
    assert.equal(sent.length, 1);
    for (const field of ["ticketCategoryId", "reportCategoryId", "logChannelId", "issueChannelId", "panelChannelId", "panelMessageId"] as const) assert.ok(stored[field], field);

    assert.deepEqual((await run()).made, []);
    assert.equal(channels.size, 6);
    assert.equal(sent.length, 1);

    channels.delete(stored.panelChannelId!);
    assert.equal((await run()).made.length, 2); // the channel and its message
    assert.equal(sent.length, 2);
});

test("tickets are hidden from everyone, and report staff are separate", async () => {
    const { guild, channels } = server();
    let stored = empty();
    await setupTickets(guild, "bot", stored, async (change) => void (stored = { ...stored, ...change }));

    const seenBy = (id: string) => channels.get(id).permissionOverwrites.filter((o: any) => o.allow?.includes(P.ViewChannel)).map((o: any) => o.id);
    for (const id of [stored.ticketCategoryId!, stored.reportCategoryId!, stored.logChannelId!]) {
        assert.equal(channels.get(id).permissionOverwrites.find((o: any) => o.id === "guild").deny.includes(P.ViewChannel), true);
    }
    assert.equal(seenBy(stored.reportCategoryId!).includes(stored.staff[0].id), false);
    assert.equal(seenBy(stored.ticketCategoryId!).includes(stored.reportStaff[0].id), false);
    assert.equal(channels.get(stored.ticketCategoryId!).type, ChannelType.GuildCategory);
});

test("what is already configured is kept", async () => {
    const { guild, roles } = server();
    let stored: IBotSettings = { ...empty(), staff: [{ id: "a-person", kind: "user" }], reportStaff: [{ id: "deleted-role", kind: "role" }] };
    await setupTickets(guild, "bot", stored, async (change) => void (stored = { ...stored, ...change }));
    assert.deepEqual(stored.staff, [{ id: "a-person", kind: "user" }]);
    assert.equal(roles.size, 1); // only report staff needed a new role
    assert.equal(stored.reportStaff.length, 1);
    assert.notEqual(stored.reportStaff[0].id, "deleted-role");
});
