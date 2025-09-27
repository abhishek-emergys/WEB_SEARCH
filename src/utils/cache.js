import Redis from 'ioredis';
import { logger } from './logger.js';

let client;
export async function connectRedis(redisUrl) {
    client = new Redis(redisUrl);
    client.on('connect', () => logger.info('Redis connected'));
    client.on('error', (e) => logger.error('Redis error', e));
}

export async function saveToCache(key, value) {
    if (!client) return;
    const ttl = parseInt(process.env.CACHE_TTL_SECONDS || '604800', 10);
    try {
        await client.set(key, JSON.stringify(value), 'EX', ttl);
    } catch (err) { logger.warn('Redis save error', err.message); }
}

export async function getFromCache(key) {
    if (!client) return null;
    try {
        const raw = await client.get(key);
        if (!raw) return null;
        return JSON.parse(raw);
    } catch (err) { logger.warn('Redis get error', err.message); return null; }
}