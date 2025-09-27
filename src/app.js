import express from 'express';
import dotenv from 'dotenv';
import helmet from 'helmet';
import cors from 'cors';
import mongoose from 'mongoose';
import loaneeRoutes from './routes/loanee.routes.js';

import { connectRedis } from './utils/cache.js';
import { logger } from './utils/logger.js';

dotenv.config();

const app = express();
app.use(express.json());
app.use(helmet());
app.use(cors());

const PORT = process.env.PORT || 3000;

// DB connect
mongoose.connect(process.env.MONGO_URI, { useNewUrlParser: true, useUnifiedTopology: true })
    .then(() => logger.info('MongoDB connected'))
    .catch(err => logger.error('MongoDB connection error', err));

// Redis connect
await connectRedis(process.env.REDIS_URL);

// Routes
app.use('/api/v1/loanee', loaneeRoutes);

app.use((err, req, res, next) => {
    logger.error(err);
    res.status(500).json({ error: 'Internal Server Error' });
});

app.listen(PORT, () => {
    logger.info(`Server running on http://localhost:${PORT}`);
});