import React, { useEffect, useState } from 'react'
import Dashboard from './components/Dashboard.jsx'
import PricingPage from './components/PricingPage.jsx'
import UserManagementPage from './components/UserManagementPage.jsx'
import UserTotalsPage from './components/UserTotalsPage.jsx'
import Navigation from './components/Navigation.jsx'
import TitleBar from './components/TitleBar.jsx'
import LoginPage from './components/LoginPage.jsx'
import './styles.css'

export default function App() {
  const [accounts, setAccounts] = useState([])
  const [currentPage, setCurrentPage] = useState('dashboard')
  const [isLoggedIn, setIsLoggedIn] = useState(false)
  const [loginCheckComplete, setLoginCheckComplete] = useState(false)

  async function checkLoginStatus() {
    try {
      if (window.api && window.api.getLoginState) {
        const loggedIn = await window.api.getLoginState()
        setIsLoggedIn(loggedIn)
      } else {
        // Fallback to localStorage if API not available
        const loggedIn = localStorage.getItem('hayek_app_logged_in') === 'true'
        setIsLoggedIn(loggedIn)
      }
    } catch (error) {
      console.error('Error checking login state:', error)
      setIsLoggedIn(false)
    }
    setLoginCheckComplete(true)
  }

  async function refreshAccounts() {
    console.log('Checking window.api:', window.api)
    console.log('All window properties:', Object.keys(window))
    
    if (!window.api) {
      console.error('❌ window.api is not available')
      console.error('❌ This means you are running in a web browser, not Electron')
      console.error('✅ SOLUTION: Look for the Electron desktop window that should have opened')
      console.error('✅ If no Electron window opened, try running: npm run dev')
      console.error('✅ Make sure to use the DESKTOP application window, not this browser tab')
      
      // Show user-friendly message in the UI
      setAccounts([{
        id: 'error',
        name: '⚠️ API Not Available - Use Electron Desktop App',
        email: 'Close this browser tab and use the desktop window instead',
        notes: 'Run "npm run dev" if no desktop window appeared'
      }])
      return
    }
    
    try {
      const rows = await window.api.listAccounts()
      setAccounts(rows)
      console.log('Successfully loaded accounts:', rows.length)
    } catch (error) {
      console.error('Error loading accounts:', error)
    }
  }

  function handleLoginSuccess() {
    setIsLoggedIn(true)
  }

  async function handleLogout() {
    try {
      if (window.api && window.api.clearLoginState) {
        await window.api.clearLoginState()
      } else {
        localStorage.removeItem('hayek_app_logged_in')
      }
      setIsLoggedIn(false)
    } catch (error) {
      console.error('Error logging out:', error)
    }
  }

  useEffect(() => { 
    checkLoginStatus()
  }, [])

  useEffect(() => {
    if (isLoggedIn) {
      refreshAccounts()
    }
  }, [isLoggedIn])

  const isElectron = window.api !== undefined

  // Show loading while checking login status
  if (!loginCheckComplete) {
    return (
      <div className="app">
        {isElectron && <TitleBar />}
        <div style={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          height: '100vh',
          background: 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)',
          color: 'white',
          fontSize: '1.2em'
        }}>
          <div style={{ textAlign: 'center' }}>
            <div style={{ fontSize: '3em', marginBottom: '20px' }}>🔄</div>
            <div>Loading Hayek Cell System...</div>
          </div>
        </div>
      </div>
    )
  }

  // Show login page if not authenticated
  if (!isLoggedIn) {
    return (
      <div className="app">
        {isElectron && <TitleBar />}
        <LoginPage onLoginSuccess={handleLoginSuccess} />
      </div>
    )
  }
  
  return (
    <div className="app">
      {isElectron && <TitleBar />}
      <div className="container">
        {isElectron && <Navigation currentPage={currentPage} onPageChange={setCurrentPage} onLogout={handleLogout} />}
      {!isElectron && (
        <div style={{
          backgroundColor: '#ffebee',
          border: '2px solid #f44336',
          borderRadius: '8px',
          padding: '16px',
          margin: '16px 0',
          color: '#c62828'
        }}>
          <h3>⚠️ Wrong Environment Detected</h3>
          <p><strong>You are viewing this in a web browser instead of the Electron desktop app.</strong></p>
          <p>Please:</p>
          <ol>
            <li>Close this browser tab</li>
            <li>Look for the Electron desktop window (should have opened automatically)</li>
            <li>If no desktop window exists, run <code>npm run dev</code> in terminal</li>
          </ol>
        </div>
      )}
      
      {/* Page Content */}
      {currentPage === 'dashboard' && (
        <Dashboard accounts={accounts} onAccountsChange={refreshAccounts} />
      )}
      
      {currentPage === 'users' && (
        <UserManagementPage />
      )}
      
      {currentPage === 'totals' && (
        <UserTotalsPage />
      )}
      
      {currentPage === 'pricing' && (
        <PricingPage />
      )}
      </div>
    </div>
  )
}