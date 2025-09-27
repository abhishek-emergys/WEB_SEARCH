import { config } from 'dotenv';
config();
import fetch from 'node-fetch';
import { logger } from '../utils/logger.js';

const GOOGLE_KEY = process.env.GOOGLE_SEARCH_KEY;
const SEARCH_ENGINE_ID = process.env.SEARCH_ENGINE_ID;

export async function searchGoogle(name, opts = {}) {
    const queries = buildQueries(name, opts);

    const results = [];

    for (const q of queries) {
        try {
            logger.info(`➡️ Query: ${q}`);
            const url = `https://www.googleapis.com/customsearch/v1?key=${GOOGLE_KEY}&cx=${SEARCH_ENGINE_ID}&q=${encodeURIComponent(q)}`;

            const r = await fetch(url);

            const data = await r.json();
            if (data.items) {
                logger.info(`📥 ${data.items.length} results from query: ${q}`);
                for (const it of data.items) {
                    results.push({ title: it.title, snippet: it.snippet, link: it.link });
                }
            }
        } catch (err) {
            logger.warn('Google search failed for query', q, err.message);
        }
        if (results.length >= 20) break; // cap
    }

    // dedupe by link
    const dedup = Array.from(new Map(results.map(r => [r.link, r])).values());
    logger.info(`✅ Total deduplicated results: ${dedup.length}`);
    return dedup;
}

function buildQueries(name, { city, dob } = {}) {
    const queries = [];

    const exactName = `"${name}"`; // exact match
    // 1) General fraud/legal terms
    queries.push(`${exactName} fraud OR scam OR "police complaint" OR FIR OR "legal case"`);

    // 2) City or DOB for disambiguation
    if (city) queries.push(`${exactName} ${city} fraud OR FIR`);
    if (dob) queries.push(`${exactName} ${dob} fraud OR legal`);

    // 3) Authoritative legal sources (priority)
    const legalSites = ['indiankanoon.org', 'barandbench.com', 'gov.in', 'judiciary.gov.in'];
    legalSites.forEach(site => queries.push(`${exactName} site:${site}`));

    // 4) Major newspapers / business portals
    const newsSites = [
        'timesofindia.indiatimes.com', 'thehindu.com', 'indiatoday.in',
        'business-standard.com', 'businesstoday.in', 'livemint.com',
        'financialexpress.com', 'maharashtratimes.com', 'loksatta.com', 'sakal.com'
    ];
    newsSites.forEach(site => queries.push(`${exactName} site:${site}`));

    return queries;
}