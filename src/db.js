import sqlite3 from 'sqlite3';
import { fileURLToPath } from 'url';
import { dirname, join } from 'path';

const __dirname = dirname(fileURLToPath(import.meta.url));
const dbPath = join(__dirname, '../database.sqlite');

const db = new sqlite3.Database(dbPath, (err) => {
    if (err) {
        console.error('Error opening database:', err);
    } else {
        console.log('Connected to SQLite database.');
        initDb();
    }
});

function initDb() {
    db.serialize(() => {
        // Users table
        db.run(`CREATE TABLE IF NOT EXISTS users (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      email TEXT UNIQUE,
      password TEXT
    )`);

        // Transactions table
        db.run(`CREATE TABLE IF NOT EXISTS transactions (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      referenceId TEXT UNIQUE,
      type TEXT, 
      amount REAL,
      currency TEXT,
      party TEXT,
      status TEXT,
      date TEXT
    )`);
    });
}

// Helpers
export const createUser = (email, password) => {
    return new Promise((resolve, reject) => {
        db.run('INSERT INTO users (email, password) VALUES (?, ?)', [email, password], function (err) {
            if (err) return reject(err);
            resolve({ id: this.lastID, email });
        });
    });
};

export const findUser = (email) => {
    return new Promise((resolve, reject) => {
        db.get('SELECT * FROM users WHERE email = ?', [email], (err, row) => {
            if (err) return reject(err);
            resolve(row);
        });
    });
};

export const createTransaction = (tx) => {
    const { referenceId, type, amount, currency, party, status } = tx;
    return new Promise((resolve, reject) => {
        db.run(
            `INSERT INTO transactions (referenceId, type, amount, currency, party, status, date) VALUES (?, ?, ?, ?, ?, ?, ?)`,
            [referenceId, type, amount, currency, party, status, new Date().toISOString()],
            function (err) {
                if (err) return reject(err);
                resolve({ id: this.lastID, ...tx });
            }
        );
    });
};

export const getTransaction = (referenceId) => {
    return new Promise((resolve, reject) => {
        db.get('SELECT * FROM transactions WHERE referenceId = ?', [referenceId], (err, row) => {
            if (err) return reject(err);
            resolve(row);
        });
    });
};

export const updateTransactionStatus = (referenceId, status) => {
    return new Promise((resolve, reject) => {
        db.run('UPDATE transactions SET status = ? WHERE referenceId = ?', [status, referenceId], function (err) {
            if (err) return reject(err);
            resolve(this.changes);
        });
    });
};

export const listTransactions = () => {
    return new Promise((resolve, reject) => {
        db.all('SELECT * FROM transactions ORDER BY id DESC', [], (err, rows) => {
            if (err) return reject(err);
            resolve(rows);
        });
    });
};
