import React, { useState } from 'react';
import axios from 'axios';
import { API_BASE_URL } from '../constants';

const Profile = ({ user, onUpdate }) => {
    const [editing, setEditing] = useState(false);
    const [profile, setProfile] = useState(user.profile);
    const [loading, setLoading] = useState(false);
    const [message, setMessage] = useState('');

    const handleUpdate = async (e) => {
        e.preventDefault();
        setLoading(true);
        try {
            const response = await axios.put(`${API_BASE_URL}/api/profile/${user.user_id}`, profile);
            onUpdate({ ...user, profile: response.data });
            setEditing(false);
            setMessage('Profile updated successfully!');
            setTimeout(() => setMessage(''), 3000);
        } catch (err) {
            console.error(err);
            setMessage('Failed to update profile');
        } finally {
            setLoading(false);
        }
    };

    return (
        <div className="profile-section">
            <div className="profile-card">
                <h3>User Profile</h3>
                <div className="profile-info">
                    <p><strong>User ID:</strong> {user.user_id}</p>
                    <p><strong>Email:</strong> {user.email}</p>
                </div>

                {editing ? (
                    <form onSubmit={handleUpdate} className="profile-form">
                        <div className="form-group">
                            <label>Username</label>
                            <input
                                type="text"
                                value={profile.username}
                                onChange={(e) => setProfile({ ...profile, username: e.target.value })}
                            />
                        </div>
                        <div className="form-group">
                            <label>Bio</label>
                            <textarea
                                value={profile.bio}
                                onChange={(e) => setProfile({ ...profile, bio: e.target.value })}
                            />
                        </div>
                        <div className="profile-actions">
                            <button type="submit" disabled={loading}>Save</button>
                            <button type="button" onClick={() => setEditing(false)}>Cancel</button>
                        </div>
                    </form>
                ) : (
                    <div className="profile-display">
                        <p><strong>Username:</strong> {user.profile.username}</p>
                        <p><strong>Bio:</strong> {user.profile.bio}</p>
                        <button onClick={() => setEditing(true)} className="edit-btn">Edit Profile</button>
                    </div>
                )}
                {message && <p className="profile-message">{message}</p>}
            </div>
        </div>
    );
};

export default Profile;
