import * as searchService from '../services/googleSearch.service.js';
import * as nlpService from '../services/nlp.service.js';
import * as aiService from '../services/ai.service.js';
import * as decisionService from '../services/decision.service.js';
import { getFromCache, saveToCache } from '../utils/cache.js';
import Loanee from '../models/loanee.model.js';
import { logger } from '../utils/logger.js';

export async function checkLoanee(req, res, next) {
    try {
        const { name, dob, city, email } = req.body;
        if (!name) {
            logger.warn('Request missing name field');
            return res.status(400).json({ error: 'name is required' })
        };

        logger.info(`🔍 Starting fraud check for: ${name} ${city || ''} ${dob || ''}`);

        const cacheKey = `${name.toLowerCase()}_${city || ''}_${dob || ''}`.replace(/\s+/g, '_');
        const cached = await getFromCache(cacheKey);
        if (cached) {
            logger.info(`✅ Cache hit for ${name}. Status: ${cached.status}`);
            return res.json({ source: 'cache', ...cached });
        }

        // 1) Search Google
        logger.info(`🌐 Searching Google for possible legal/fraud cases for ${name}...`);
        const results = await searchService.searchGoogle(name, { city, dob });
        logger.info(`📄 Google search returned ${results.length} results.`);
        if (!results || results.length === 0) {
            // save empty result to cache
            logger.info(`✅ No results found for ${name}. Marking as clear.`);
            const payload = { status: 'clear', cases: [] };
            await saveToCache(cacheKey, payload);
            return res.json({ source: 'search', ...payload });
        }

        // 2) Preprocess + local NLP filter
        logger.info(`🧠 Running local NLP classifier on ${results.length} results...`);
        const classified = await nlpService.classifyResults(results);
        const fraudHits = classified.filter(r => r.label === 'fraud');
        const legalHits = classified.filter(r => r.label === 'legal');
        logger.info(`📊 Classified results — Fraud: ${fraudHits.length}, Legal: ${legalHits.length}`);

        // 3) If local model finds high-confidence fraud/legal -> skip LLM
        const highConfidence = classified.filter(r => r.label !== 'irrelevant' && r.confidence >= 0.9);
        let finalCases = [];

        if (highConfidence.length > 0) {
            logger.info(`🚨 Found ${highConfidence.length} high-confidence cases locally. Skipping LLM.`);
            finalCases = highConfidence.map(r => ({ title: r.title, url: r.link, type: r.label, confidence: r.confidence }));
        } else {
            // 4) Call LLM verifier for ambiguous results
            logger.info(`🤖 Passing ${classified.length} ambiguous results to LLM verifier...`);
            const ambiguous = classified.slice(0, 6); // limit to top N
            finalCases = await aiService.verifyCases(name, { city, dob }, ambiguous);
            logger.info(`📚 AI verifier returned ${finalCases.length} confirmed cases.`);
        }

        const status = finalCases.length > 0 ? 'found' : 'clear';
        logger.info(`✅ Final decision for ${name}: ${status.toUpperCase()}`);

        const riskScore = decisionService.computeRisk(finalCases);
        logger.info(`⚖️ Computed risk score: ${riskScore}`);

        const responsePayload = { status, cases: finalCases };
        await Loanee.create({ name, dob, city, results: finalCases, checkedAt: new Date(), riskScore: decisionService.computeRisk(finalCases) });
        await saveToCache(cacheKey, responsePayload);

        return res.json({ source: 'fresh', ...responsePayload });
    } catch (err) {
        logger.error('checkLoanee failed', err);
        next(err);
    }
}