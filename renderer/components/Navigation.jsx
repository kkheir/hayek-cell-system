import React from 'react'

export default function Navigation({ currentPage, onPageChange, onLogout }) {
  function handleLogout() {
    if (window.confirm('Are you sure you want to log out?')) {
      onLogout?.()
    }
  }

  return (
    <nav className="navigation">
      <div className="nav-left">
        <button 
          className={`nav-button ${currentPage === 'dashboard' ? 'active' : ''}`}
          onClick={() => onPageChange('dashboard')}
        >
          📊 Dashboard
        </button>
        <button 
          className={`nav-button ${currentPage === 'users' ? 'active' : ''}`}
          onClick={() => onPageChange('users')}
        >
          👥 User Management
        </button>
        <button 
          className={`nav-button ${currentPage === 'totals' ? 'active' : ''}`}
          onClick={() => onPageChange('totals')}
        >
          � User Totals
        </button>
        <button 
          className={`nav-button ${currentPage === 'pricing' ? 'active' : ''}`}
          onClick={() => onPageChange('pricing')}
        >
          💰 Pricing Management
        </button>
      </div>
      
      <div className="nav-right">
        <button 
          className="nav-button logout-button"
          onClick={handleLogout}
          title="Log out of the system"
        >
          🚪 Logout
        </button>
      </div>

      <style jsx>{`
        .navigation {
          display: flex;
          justify-content: space-between;
          align-items: center;
        }
        
        .nav-left {
          display: flex;
          gap: 10px;
        }
        
        .nav-right {
          display: flex;
          gap: 10px;
        }
        
        .logout-button {
          background-color: #dc3545 !important;
        }
        
        .logout-button:hover {
          background-color: #c82333 !important;
        }
      `}</style>
    </nav>
  )
}