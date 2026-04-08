const sqlite3 = require('sqlite3').verbose();
const { open } = require('sqlite');
const path = require('path');

let db = null;

async function initializeDatabase() {
    try {
        // Create database connection
        db = await open({
            filename: path.join(__dirname, 'smartprep.db'),
            driver: sqlite3.Database
        });

        console.log('📊 Connected to SQLite database');

        // Create users table if it doesn't exist
        await db.exec(`
            CREATE TABLE IF NOT EXISTS users (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                username TEXT UNIQUE NOT NULL,
                email TEXT UNIQUE NOT NULL,
                password TEXT NOT NULL,
                full_name TEXT NOT NULL,
                created_at TEXT NOT NULL,
                last_login TEXT,
                is_active INTEGER DEFAULT 1
            )
        `);

        // Create progress table for tracking completed topics
        await db.exec(`
            CREATE TABLE IF NOT EXISTS progress (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                user_id INTEGER NOT NULL,
                subject TEXT NOT NULL,
                topic TEXT NOT NULL,
                completed INTEGER DEFAULT 0,
                date_completed TEXT,
                created_at TEXT NOT NULL,
                FOREIGN KEY (user_id) REFERENCES users(id),
                UNIQUE(user_id, subject, topic)
            )
        `);

        console.log('✅ Database tables initialized');
        return db;

    } catch (error) {
        console.error('❌ Database initialization error:', error);
        throw error;
    }
}

async function getDatabase() {
    if (!db) {
        await initializeDatabase();
    }
    return db;
}

module.exports = {
    initializeDatabase,
    getDatabase
};
