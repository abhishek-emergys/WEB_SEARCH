// Placeholder: local NLP classifier. In production replace with an actual HF model wrapper
// This file returns [{ title, snippet, link, label, confidence }]

export async function classifyResults(results) {
    // Naive keyword-based fallback for starter. Replace with DistilBERT inference.
    const keywordsFraud = ['fraud', 'scam', 'investment fraud'];
    const keywordsLegal = ['complaint', 'FIR', 'sued', 'lawsuit', 'legal notice', 'charged'];

    return results.map(r => {
        const text = `${r.title} ${r.snippet}`.toLowerCase();
        let label = 'irrelevant';
        let confidence = 0.2;
        if (keywordsFraud.some(k => text.includes(k))) { label = 'fraud'; confidence = 0.85; }
        if (keywordsLegal.some(k => text.includes(k))) { label = 'legal'; confidence = Math.max(confidence, 0.8); }
        // bump confidence if multiple keywords
        if (keywordsFraud.some(k => text.includes(k)) && keywordsLegal.some(k => text.includes(k))) confidence = 0.92;
        return { title: r.title, snippet: r.snippet, link: r.link, label, confidence };
    });
}