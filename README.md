# Fraud Checker AI - Starter

This repository is a starter template for building a fraud & legal case detection pipeline using Google Custom Search + local NLP + OpenAI verification.

## Quick start

1. Copy `.env.example` to `.env` and populate keys.
2. Install dependencies:

```bash
npm install
```

3. Start MongoDB and Redis locally (or provide remote URLs in `.env`).

4. Run the server:

```bash
npm run dev
```

## Endpoints

- POST `/api/v1/loanee/check` with JSON `{ "name": "John Doe", "city": "Pune", "dob": "1990-01-01" }`

## Next steps

- Replace `nlp.service.js` with a real Hugging Face DistilBERT classifier (node binding or a small Python microservice).
- Tighten the prompts in `ai.service.js` and add rate-limiting & retry logic.
- Add unit tests and CI.
