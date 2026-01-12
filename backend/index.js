require('dotenv').config();
const express = require('express');
const cors = require('cors');
const bodyParser = require('body-parser');
const { Pool } = require('pg');
const http = require('http');
const { Server } = require('socket.io');

const app = express();
const server = http.createServer(app);
const io = new Server(server, {
    cors: {
        origin: 'http://localhost:5174',
        credentials: true
    }
});

const PORT = process.env.PORT || 5001;

// Database connection
const pool = new Pool({
    connectionString: process.env.DATABASE_URL,
});

// Initialize database
const initDb = async () => {
    try {
        await pool.query(`
            CREATE TABLE IF NOT EXISTS users (
                id SERIAL PRIMARY KEY,
                user_id TEXT UNIQUE NOT NULL,
                email TEXT UNIQUE NOT NULL,
                password TEXT NOT NULL,
                created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
            );
        `);

        await pool.query(`
            CREATE TABLE IF NOT EXISTS profiles (
                id SERIAL PRIMARY KEY,
                user_id TEXT UNIQUE REFERENCES users(user_id) ON DELETE CASCADE,
                username TEXT,
                bio TEXT DEFAULT 'No bio yet...',
                avatar_url TEXT,
                updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
            );
        `);
        console.log('Database initialized');
    } catch (err) {
        console.error('Error initializing database:', err);
    }
};
initDb();

app.use(cors({
    origin: 'http://localhost:5174', // Match the Vite port
    credentials: true
}));
app.use(bodyParser.json());

// Game State
let gameState = {
    currentQuestion: null,
    players: {},
    roundActive: false
};

const generateQuestion = () => {
    const ops = ['+', '-', '*'];
    const op = ops[Math.floor(Math.random() * ops.length)];
    let a, b;
    if (op === '*') {
        a = Math.floor(Math.random() * 12) + 1;
        b = Math.floor(Math.random() * 12) + 1;
    } else {
        a = Math.floor(Math.random() * 50) + 1;
        b = Math.floor(Math.random() * 50) + 1;
    }
    const question = `${a} ${op} ${b}`;
    const answer = eval(question);
    return { question, answer };
};

const startNewRound = () => {
    gameState.currentQuestion = generateQuestion();
    gameState.roundActive = true;
    io.emit('newQuestion', { question: gameState.currentQuestion.question });
};

io.on('connection', (socket) => {
    console.log('User connected:', socket.id);

    socket.on('joinGame', (userData) => {
        gameState.players[socket.id] = {
            userId: userData.user_id,
            username: userData.username || userData.user_id,
            score: 0
        };
        io.emit('updatePlayers', Object.values(gameState.players));

        if (!gameState.roundActive) {
            startNewRound();
        } else {
            socket.emit('newQuestion', { question: gameState.currentQuestion.question });
        }
    });

    socket.on('submitAnswer', (answer) => {
        if (!gameState.roundActive) return;

        if (parseInt(answer) === gameState.currentQuestion.answer) {
            gameState.roundActive = false;
            if (gameState.players[socket.id]) {
                gameState.players[socket.id].score += 10;
            }

            io.emit('roundWon', {
                winner: gameState.players[socket.id],
                answer: gameState.currentQuestion.answer
            });

            io.emit('updatePlayers', Object.values(gameState.players));

            setTimeout(() => {
                startNewRound();
            }, 3000);
        }
    });

    socket.on('disconnect', () => {
        delete gameState.players[socket.id];
        io.emit('updatePlayers', Object.values(gameState.players));
        console.log('User disconnected:', socket.id);
    });
});

app.get('/api/question', (req, res) => {
    res.json(generateQuestion());
});

app.get('/', (req, res) => {
    res.send('Backend is running with Real-time Multiplayer support and Practice API');
});

const generateUserId = (email) => {
    const prefix = email.split('@')[0].replace(/[^a-zA-Z0-9]/g, '').toLowerCase();
    const random = Math.floor(1000 + Math.random() * 9000);
    return `${prefix}_${random}`;
};

app.post('/api/register', async (req, res) => {
    const { email, password } = req.body;
    if (!email || !password) {
        return res.status(400).json({ message: 'Email and password are required' });
    }

    try {
        const userExists = await pool.query('SELECT * FROM users WHERE email = $1', [email]);
        if (userExists.rows.length > 0) {
            return res.status(400).json({ message: 'User already exists' });
        }

        const userId = generateUserId(email);
        const client = await pool.connect();
        try {
            await client.query('BEGIN');
            const newUser = await client.query(
                'INSERT INTO users (user_id, email, password) VALUES ($1, $2, $3) RETURNING *',
                [userId, email, password]
            );
            await client.query(
                'INSERT INTO profiles (user_id, username) VALUES ($1, $2)',
                [userId, userId]
            );
            await client.query('COMMIT');
            res.status(201).json({ message: 'User registered successfully', user_id: userId });
        } catch (err) {
            await client.query('ROLLBACK');
            throw err;
        } finally {
            client.release();
        }
    } catch (err) {
        console.error(err);
        res.status(500).json({ message: 'Server error during registration' });
    }
});

app.post('/api/login', async (req, res) => {
    const { email, password } = req.body;
    if (!email || !password) {
        return res.status(400).json({ message: 'Email and password are required' });
    }

    try {
        const user = await pool.query(
            'SELECT * FROM users WHERE email = $1 AND password = $2',
            [email, password]
        );
        if (user.rows.length === 0) {
            return res.status(401).json({ message: 'Invalid email or password' });
        }
        const userData = user.rows[0];
        const profile = await pool.query('SELECT * FROM profiles WHERE user_id = $1', [userData.user_id]);
        res.status(200).json({
            message: 'Login successful',
            user: {
                email: userData.email,
                user_id: userData.user_id,
                profile: profile.rows[0]
            }
        });
    } catch (err) {
        console.error(err);
        res.status(500).json({ message: 'Server error during login' });
    }
});

app.get('/api/profile/:userId', async (req, res) => {
    const { userId } = req.params;
    try {
        const profile = await pool.query('SELECT * FROM profiles WHERE user_id = $1', [userId]);
        if (profile.rows.length === 0) return res.status(404).json({ message: 'Profile not found' });
        res.status(200).json(profile.rows[0]);
    } catch (err) {
        console.error(err);
        res.status(500).json({ message: 'Error fetching profile' });
    }
});

app.put('/api/profile/:userId', async (req, res) => {
    const { userId } = req.params;
    const { username, bio, avatar_url } = req.body;
    try {
        const updatedProfile = await pool.query(
            'UPDATE profiles SET username = $1, bio = $2, avatar_url = $3, updated_at = CURRENT_TIMESTAMP WHERE user_id = $4 RETURNING *',
            [username, bio, avatar_url, userId]
        );
        res.status(200).json(updatedProfile.rows[0]);
    } catch (err) {
        console.error(err);
        res.status(500).json({ message: 'Error updating profile' });
    }
});

server.listen(PORT, () => {
    console.log(`Server is running on http://localhost:${PORT}`);
});
