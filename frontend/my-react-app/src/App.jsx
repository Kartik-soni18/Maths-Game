import { useState } from 'react'
import Login from './components/Login'
import Register from './components/Register'
import Profile from './components/Profile'
import Sidebar from './components/Sidebar'
import CalculationGame from './components/CalculationGame'
import PracticeMode from './components/PracticeMode'
import './index.css'

function App() {
  const [isLogin, setIsLogin] = useState(true)
  const [user, setUser] = useState(null)
  const [activeTab, setActiveTab] = useState('profile')

  const handleToggle = () => setIsLogin(!isLogin)
  const handleLoginSuccess = (userData) => {
    setUser(userData)
  }

  const handleLogout = () => {
    setUser(null)
    setIsLogin(true)
  }

  const handleProfileUpdate = (updatedUserData) => {
    setUser(updatedUserData)
  }

  const getPageTitle = (tab) => {
    if (tab === 'calculation-practice') return 'Practice Mode';
    if (tab === 'calculation-vs') return 'VS Mode';
    return tab.charAt(0).toUpperCase() + tab.slice(1);
  }

  return (
    <div className="app-container main-layout-container">
      {user ? (
        <div className="main-layout">
          <Sidebar activeTab={activeTab} onTabChange={setActiveTab} />
          <div className="main-content">
            <header className="main-header">
              <div className="header-actions">
                <h1>{getPageTitle(activeTab)}</h1>
                <div className="user-badge">
                  <span className="user-name-badge">{user.profile?.username || user.user_id}</span>
                  <button onClick={handleLogout} className="logout-btn">Logout</button>
                </div>
              </div>
            </header>

            <div className="content-area">
              {activeTab === 'profile' && (
                <Profile user={user} onUpdate={handleProfileUpdate} />
              )}
              {activeTab === 'calculation-practice' && (
                <PracticeMode />
              )}
              {activeTab === 'calculation-vs' && (
                <CalculationGame user={user} />
              )}
            </div>
          </div>
        </div>
      ) : (
        <div className="auth-wrapper">
          {isLogin ? (
            <Login onToggle={handleToggle} onLoginSuccess={handleLoginSuccess} />
          ) : (
            <Register onToggle={handleToggle} />
          )}
        </div>
      )}
    </div>
  )
}

export default App
