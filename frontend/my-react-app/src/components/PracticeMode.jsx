import React, { useState, useEffect, useRef } from 'react';
import axios from 'axios';
import { API_BASE_URL } from '../constants';

const PracticeMode = () => {
    const [timeLeft, setTimeLeft] = useState(0);
    const [gameActive, setGameActive] = useState(false);
    const [question, setQuestion] = useState(null);
    const [answer, setAnswer] = useState('');
    const [score, setScore] = useState(0);
    const [lastResult, setLastResult] = useState(null); // 'correct' or 'wrong'
    const inputRef = useRef(null);
    const timerRef = useRef(null);

    const fetchQuestion = async () => {
        try {
            const response = await axios.get(`${API_BASE_URL}/api/question`);
            setQuestion(response.data);
            setAnswer('');
        } catch (err) {
            console.error('Error fetching question:', err);
        }
    };

    const startGame = (time) => {
        setScore(0);
        setTimeLeft(time);
        setGameActive(true);
        setLastResult(null);
        fetchQuestion();
    };

    useEffect(() => {
        if (gameActive && timeLeft > 0) {
            timerRef.current = setInterval(() => {
                setTimeLeft((prev) => prev - 1);
            }, 1000);
        } else if (timeLeft === 0) {
            setGameActive(false);
            clearInterval(timerRef.current);
        }
        return () => clearInterval(timerRef.current);
    }, [gameActive, timeLeft]);

    const handleSubmit = (e) => {
        e.preventDefault();
        if (!gameActive) return;

        if (parseInt(answer) === question.answer) {
            setScore(prev => prev + 1);
            setLastResult('correct');
            fetchQuestion();
        } else {
            setLastResult('wrong');
        }
    };

    return (
        <div className="practice-container">
            <div className="practice-header">
                <h2>Practice Mode</h2>
                <div className="timer-options">
                    <button onClick={() => startGame(10)} disabled={gameActive}>10 Seconds</button>
                    <button onClick={() => startGame(20)} disabled={gameActive}>20 Seconds</button>
                    <button onClick={() => startGame(30)} disabled={gameActive}>30 Seconds</button>
                </div>
            </div>

            <div className="practice-body">
                {gameActive ? (
                    <div className="game-card practice-card">
                        <div className="game-stats">
                            <div className="stat-item">Time: <span className="highlight">{timeLeft}s</span></div>
                            <div className="stat-item">Score: <span className="highlight">{score}</span></div>
                        </div>
                        <div className="question-display">
                            <h1 className="question-text">{question?.question}</h1>
                            <form onSubmit={handleSubmit} className="answer-form">
                                <input
                                    ref={inputRef}
                                    type="number"
                                    value={answer}
                                    onChange={(e) => setAnswer(e.target.value)}
                                    placeholder="?"
                                    autoFocus
                                />
                                <button type="submit">Go</button>
                            </form>
                            {lastResult && (
                                <p className={`feedback ${lastResult}`}>{lastResult === 'correct' ? '✅ Great!' : '❌ Try again'}</p>
                            )}
                        </div>
                    </div>
                ) : (
                    <div className="game-card practice-card empty">
                        {timeLeft === 0 && score > 0 ? (
                            <div className="game-over">
                                <h2>Time's Up!</h2>
                                <p className="final-score">Final Score: {score}</p>
                                <p>Select a time above to try again.</p>
                            </div>
                        ) : (
                            <div className="game-start-prompt">
                                <p>Select a time to start your practice session</p>
                            </div>
                        )}
                    </div>
                )}
            </div>
        </div>
    );
};

export default PracticeMode;
