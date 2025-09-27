import mongoose from 'mongoose';

const ResultSchema = new mongoose.Schema({
    title: String,
    url: String,
    type: String,
    confidence: Number
}, { _id: false });

const LoaneeSchema = new mongoose.Schema({
    name: { type: String, required: true },
    dob: String,
    city: String,
    email: String,
    results: [ResultSchema],
    checkedAt: { type: Date, default: Date.now },
    riskScore: Number
});

export default mongoose.model('Loanee', LoaneeSchema);