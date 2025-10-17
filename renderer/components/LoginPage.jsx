import React, { useState } from 'react'

export default function LoginPage({ onLoginSuccess }) {
  const [form, setForm] = useState({ username: '', password: '' })
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)

  const VALID_USERNAME = 'admin'
  const VALID_PASSWORD = 'Test%1234'

  async function handleSubmit(e) {
    e.preventDefault()
    setLoading(true)
    setError('')

    // Simulate slight delay for better UX
    await new Promise(resolve => setTimeout(resolve, 500))

    if (form.username === VALID_USERNAME && form.password === VALID_PASSWORD) {
      try {
        // Save login state to app data
        if (window.api && window.api.saveLoginState) {
          const result = await window.api.saveLoginState(true)
          if (!result.success) {
            throw new Error(result.error || 'Failed to save login state')
          }
        } else {
          // Fallback to localStorage if API not available
          localStorage.setItem('hayek_app_logged_in', 'true')
        }
        
        onLoginSuccess?.()
      } catch (error) {
        console.error('Error saving login state:', error)
        setError('Login successful but failed to save state')
      }
    } else {
      setError('Invalid username or password')
    }

    setLoading(false)
  }

  return (
    <div className="login-page">
      <div className="login-container">
        <div className="login-card">
          <div className="login-header">
            <div className="company-logo">
              <h1>📱 Hayek Telecom</h1>
              <p>Accounts Dashboard System</p>
            </div>
          </div>

          <form className="login-form" onSubmit={handleSubmit}>
            <h2>🔐 Sign In</h2>
            <p className="login-subtitle">Enter your credentials to access the dashboard</p>

            {error && (
              <div className="error-message">
                ❌ {error}
              </div>
            )}

            <div className="form-group">
              <label htmlFor="username">Username:</label>
              <input
                id="username"
                type="text"
                placeholder="Enter username"
                value={form.username}
                onChange={e => setForm({ ...form, username: e.target.value })}
                required
                disabled={loading}
                autoComplete="username"
              />
            </div>

            <div className="form-group">
              <label htmlFor="password">Password:</label>
              <input
                id="password"
                type="password"
                placeholder="Enter password"
                value={form.password}
                onChange={e => setForm({ ...form, password: e.target.value })}
                required
                disabled={loading}
                autoComplete="current-password"
              />
            </div>

            <button 
              type="submit" 
              className="login-button"
              disabled={loading || !form.username || !form.password}
            >
              {loading ? '🔄 Signing In...' : '🚀 Sign In'}
            </button>

            <div className="login-info">
              <p>💡 <strong>Note:</strong> Your login will be remembered on this device</p>
            </div>
          </form>
        </div>
      </div>

      <style jsx>{`
        .login-page {
          position: fixed;
          top: 0;
          left: 0;
          right: 0;
          bottom: 0;
          background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
          display: flex;
          align-items: center;
          justify-content: center;
          z-index: 9999;
        }

        .login-container {
          width: 100%;
          max-width: 400px;
          padding: 20px;
        }

        .login-card {
          background: white;
          border-radius: 12px;
          box-shadow: 0 20px 60px rgba(0, 0, 0, 0.15);
          overflow: hidden;
        }

        .login-header {
          background: linear-gradient(135deg, #4CAF50 0%, #45a049 100%);
          color: white;
          padding: 30px 20px;
          text-align: center;
        }

        .company-logo h1 {
          margin: 0 0 5px 0;
          font-size: 2em;
          font-weight: bold;
        }

        .company-logo p {
          margin: 0;
          opacity: 0.9;
          font-size: 0.9em;
        }

        .login-form {
          padding: 30px;
        }

        .login-form h2 {
          margin: 0 0 5px 0;
          color: #333;
          font-size: 1.5em;
        }

        .login-subtitle {
          margin: 0 0 25px 0;
          color: #666;
          font-size: 0.9em;
        }

        .form-group {
          margin-bottom: 20px;
        }

        .form-group label {
          display: block;
          margin-bottom: 5px;
          font-weight: 600;
          color: #333;
        }

        .form-group input {
          width: 100%;
          padding: 12px 15px;
          border: 2px solid #ddd;
          border-radius: 6px;
          font-size: 16px;
          transition: border-color 0.3s ease;
          box-sizing: border-box;
        }

        .form-group input:focus {
          outline: none;
          border-color: #4CAF50;
        }

        .form-group input:disabled {
          background-color: #f5f5f5;
          cursor: not-allowed;
        }

        .login-button {
          width: 100%;
          padding: 15px;
          background: linear-gradient(135deg, #4CAF50 0%, #45a049 100%);
          color: white;
          border: none;
          border-radius: 6px;
          font-size: 16px;
          font-weight: 600;
          cursor: pointer;
          transition: all 0.3s ease;
        }

        .login-button:hover:not(:disabled) {
          transform: translateY(-2px);
          box-shadow: 0 5px 15px rgba(76, 175, 80, 0.3);
        }

        .login-button:disabled {
          opacity: 0.6;
          cursor: not-allowed;
          transform: none;
        }

        .error-message {
          background: #ffebee;
          color: #c62828;
          padding: 10px 15px;
          border-radius: 6px;
          margin-bottom: 20px;
          font-size: 0.9em;
          border-left: 4px solid #f44336;
        }

        .login-info {
          margin-top: 20px;
          padding-top: 20px;
          border-top: 1px solid #eee;
          text-align: center;
        }

        .login-info p {
          margin: 0;
          color: #666;
          font-size: 0.8em;
        }

        @media (max-width: 480px) {
          .login-container {
            padding: 10px;
          }
          
          .login-form {
            padding: 20px;
          }
          
          .login-header {
            padding: 20px;
          }
        }
      `}</style>
    </div>
  )
}