export function computeRisk(cases) {
    if (!cases || cases.length === 0) return 0;
    // simple weighted risk: fraud=50, legal=30 * confidence
    let score = 0;
    for (const c of cases) {
        if (c.type?.toLowerCase() === 'fraud') score += 50 * (c.confidence || 1);
        else score += 30 * (c.confidence || 1);
    }
    return Math.min(100, Math.round(score));
}