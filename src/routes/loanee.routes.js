import express from 'express';
import { checkLoanee } from '../controllers/loanee.controller.js';

const router = express.Router();

router.post('/check', checkLoanee);

export default router;