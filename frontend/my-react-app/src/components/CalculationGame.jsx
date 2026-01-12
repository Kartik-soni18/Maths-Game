import React, { useState, useEffect, useRef } from 'react';
import { io } from 'socket.io-client';
import { API_BASE_URL } from '../constants';

const CalculationGame = ({ user }) => {
    const [socket, setSocket] = useState(null);
    const [question, setQuestion] = useState(null);
    const [answer, setAnswer] = useState('');
    const [players, setPlayers] = useState([]);
    const [lastWinner, setLastWinner] = useState(null);
    const inputRef = useRef(null);

    useEffect(() => {
        const newSocket = io(API_BASE_URL);
        setSocket(newSocket);

        newSocket.emit('joinGame', {
            user_id: user.user_id,
            username: user.profile?.username
        });

        newSocket.on('newQuestion', (data) => {
            setQuestion(data.question);
            setAnswer('');
            setLastWinner(null);
            setTimeout(() => inputRef.current?.focus(), 100);
        });

        newSocket.on('updatePlayers', (data) => {
            setPlayers(data);
        });

        newSocket.on('roundWon', (data) => {
            setLastWinner(data);
        });

        return () => newSocket.close();
    }, [user]);

    const handleSubmit = (e) => {
        e.preventDefault();
        if (answer.trim() && socket) {
            socket.emit('submitAnswer', answer);
        }
    };

    return (
        <div className="game-container">
            <div className="game-main">
                <div className="game-card">
                    <h2>Real-Time Calculation</h2>
                    {lastWinner ? (
                        <div className="winner-announcement">
                            <p className="winner-text">🎉 {lastWinner.winner.username} won the round!</p>
                            <p className="answer-text">The answer was: {lastWinner.answer}</p>
                            <p>Next question coming soon...</p>
                        </div>
                    ) : (
                        <div className="question-display">
                            <p className="solve-text">Solve this:</p>
                            <h1 className="question-text">{question || 'Waiting for question...'}</h1>
                            <form onSubmit={handleSubmit} className="answer-form">
                                <input
                                    ref={inputRef}
                                    type="number"
                                    value={answer}
                                    onChange={(e) => setAnswer(e.target.value)}
                                    placeholder="Type your answer..."
                                    autoFocus
                                />
                                <button type="submit">Submit</button>
                            </form>
                        </div>
                    )}
                </div>
            </div>

            <div className="game-sidebar">
                <div className="players-card">
                    <h3>Players</h3>
                    <div className="players-list">
                        {players.map((player, idx) => (
                            <div key={idx} className="player-item">
                                <span className="player-name">{player.username}</span>
                                <span className="player-score">{player.score} pts</span>
                            </div>
                        ))}
                    </div>
                </div>
            </div>
        </div>
    );
};

export default CalculationGame;
