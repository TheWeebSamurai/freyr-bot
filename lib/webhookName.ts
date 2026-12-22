/** Discord refuses webhook names containing "discord" or "clyde", and the names "everyone" and "here". */
export function webhookName(name: string) {
    const safe = String(name).replace(/discord|clyde/gi, "").replace(/\s+/g, " ").trim().slice(0, 80);
    return !safe || /^(everyone|here)$/i.test(safe) ? "FreyrAds user" : safe;
}
