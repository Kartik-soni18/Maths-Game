import React, { useState } from 'react';

const Sidebar = ({ activeTab, onTabChange }) => {
    return (
        <div className="sidebar">
            <div className="sidebar-header">
                <h3>Math Game</h3>
            </div>
            <nav className="sidebar-nav">
                <div
                    className={`nav-item ${activeTab === 'profile' ? 'active' : ''}`}
                    onClick={() => onTabChange('profile')}
                >
                    <span className="icon">👤</span> Profile
                </div>

                <div className="nav-item-dropdown">
                    <div className={`nav-item ${activeTab.startsWith('calculation') ? 'active' : ''}`}>
                        <span className="icon">🔢</span> Calculation
                    </div>
                    <div className="dropdown-content">
                        <div
                            className={`dropdown-item ${activeTab === 'calculation-practice' ? 'active' : ''}`}
                            onClick={() => onTabChange('calculation-practice')}
                        >
                            🎯 Practice Mode
                        </div>
                        <div
                            className={`dropdown-item ${activeTab === 'calculation-vs' ? 'active' : ''}`}
                            onClick={() => onTabChange('calculation-vs')}
                        >
                            ⚔️ VS Mode
                        </div>
                    </div>
                </div>
            </nav>
        </div>
    );
};

export default Sidebar;
