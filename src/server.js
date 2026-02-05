import express from 'express';
import cors from 'cors';
import dotenv from 'dotenv';
import bcrypt from 'bcryptjs';
import * as db from './db.js';
import * as momo from './momo.js';

dotenv.config();

const app = express();
const PORT = process.env.PORT || 4000;

app.use(cors({ origin: process.env.CORS_ORIGIN || '*' }));
app.use(express.json());

// Auth Routes (Demo only - simplified)
app.post('/api/register', async (req, res) => {
    const { email, password } = req.body;
    if (!email || !password) return res.status(400).json({ error: 'Missing fields' });

    try {
        const hashedPassword = await bcrypt.hash(password, 10);
        const user = await db.createUser(email, hashedPassword);
        res.json({ message: 'User created', userId: user.id });
    } catch (err) {
        if (err.message && err.message.includes('SQLITE_CONSTRAINT')) {
            return res.status(409).json({ error: 'User already exists' });
        }
        res.status(500).json({ error: 'Database error' });
    }
});

app.post('/api/login', async (req, res) => {
    const { email, password } = req.body;
    try {
        const user = await db.findUser(email);
        if (!user) return res.status(401).json({ error: 'Invalid credentials' });

        const match = await bcrypt.compare(password, user.password);
        if (match) res.json({ message: 'Logged in', email: user.email });
        else res.status(401).json({ error: 'Invalid credentials' });
    } catch (err) {
        res.status(500).json({ error: 'Login invalid' });
    }
});

// MoMo Routes

// Request To Pay (Collection)
app.post('/api/pay/request', async (req, res) => {
    const { amount, currency, payer } = req.body;

    try {
        const referenceId = await momo.requestToPay(amount, currency, payer);

        // Save pending transaction
        await db.createTransaction({
            referenceId,
            type: 'collection',
            amount,
            currency,
            party: payer,
            status: 'PENDING'
        });

        res.json({ message: 'Request to pay sent', referenceId });
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

// Send Money (Disbursement)
app.post('/api/pay/send', async (req, res) => {
    const { amount, currency, payee } = req.body;

    try {
        const referenceId = await momo.transfer(amount, currency, payee);

        // Save pending transaction
        await db.createTransaction({
            referenceId,
            type: 'disbursement',
            amount,
            currency,
            party: payee,
            status: 'PENDING'
        });

        res.json({ message: 'Transfer sent', referenceId });
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

// Get Transaction Status & Update DB
app.get('/api/status/:referenceId', async (req, res) => {
    const { referenceId } = req.params;

    try {
        const tx = await db.getTransaction(referenceId);
        if (!tx) return res.status(404).json({ error: 'Transaction not found locally' });

        const service = tx.type; // 'collection' or 'disbursement'
        const statusData = await momo.getTransactionStatus(service, referenceId);

        // Update local status if changed
        if (statusData.status && statusData.status !== tx.status) {
            await db.updateTransactionStatus(referenceId, statusData.status);
            tx.status = statusData.status;
        }

        res.json(tx);
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

// List Transactions
app.get('/api/transactions', async (req, res) => {
    try {
        const list = await db.listTransactions();
        res.json(list);
    } catch (err) {
        res.status(500).json({ error: 'Database error' });
    }
});

app.listen(PORT, () => {
    console.log(`Server running on http://localhost:${PORT}`);
});
