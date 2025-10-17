import React, { useState, useEffect } from 'react'
import SearchableSelect from './SearchableSelect.jsx'

export default function UserTotalsPage() {
  const [userTotals, setUserTotals] = useState([])
  const [filteredTotals, setFilteredTotals] = useState([])
  const [searchTerm, setSearchTerm] = useState('')
  const [sortBy, setSortBy] = useState('name') // 'name', 'total_asc', 'total_desc'
  const [isLoading, setIsLoading] = useState(true)
  const [isExporting, setIsExporting] = useState(false)

  async function loadUserTotals() {
    if (!window.api) {
      console.error('API not available')
      return
    }

    setIsLoading(true)
    try {
      // Get all accounts
      const accounts = await window.api.listAccounts()
      
      // Get all entries
      const entriesData = await window.api.listEntries({})
      const entries = entriesData.rows || []

      // Calculate totals for each user
      const totalsMap = new Map()
      
      // Initialize all accounts with 0 total
      accounts.forEach(account => {
        totalsMap.set(account.id, {
          id: account.id,
          name: account.name,
          phone: account.phone || '',
          total: 0,
          entriesCount: 0
        })
      })

      // Sum up entries for each account
      entries.forEach(entry => {
        if (totalsMap.has(entry.account_id)) {
          const userTotal = totalsMap.get(entry.account_id)
          userTotal.total += Number(entry.amount || 0)
          userTotal.entriesCount += 1
        }
      })

      const totalsArray = Array.from(totalsMap.values())
      setUserTotals(totalsArray)
      setFilteredTotals(totalsArray)
    } catch (error) {
      console.error('Error loading user totals:', error)
    } finally {
      setIsLoading(false)
    }
  }

  useEffect(() => {
    loadUserTotals()
  }, [])

  // Filter and sort users
  useEffect(() => {
    let filtered = userTotals.filter(user => 
      user.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
      (user.phone && user.phone.includes(searchTerm))
    )

    // Sort the filtered results
    filtered.sort((a, b) => {
      switch (sortBy) {
        case 'name':
          return a.name.localeCompare(b.name)
        case 'total_desc':
          return b.total - a.total
        case 'total_asc':
          return a.total - b.total
        default:
          return a.name.localeCompare(b.name)
      }
    })

    setFilteredTotals(filtered)
  }, [userTotals, searchTerm, sortBy])

  async function exportPdf() {
    if (!window.api) {
      alert('Export not available - API not loaded')
      return
    }

    setIsExporting(true)

    try {
      const title = 'User Totals Report'
      const period = 'All Time'
      
      // Prepare data for PDF export
      const rows = filteredTotals.map(user => ({
        date: '', // Not applicable for totals
        account_name: user.name,
        package_name: '', // Not applicable for totals
        amount: user.total,
        description: `${user.entriesCount} entries total`
      }))

      const summary = {
        count: filteredTotals.length,
        total: filteredTotals.reduce((sum, user) => sum + user.total, 0)
      }

      const result = await window.api.exportPdf({ 
        title, 
        period, 
        rows, 
        summary 
      })

      if (result.canceled) {
        return
      }

      if (result.success) {
        alert(`✅ PDF exported successfully!\nFile saved to: ${result.filePath}`)
      } else {
        throw new Error(result.error || 'Unknown export error')
      }

    } catch (error) {
      console.error('Error exporting PDF:', error)
      alert(`❌ Export failed: ${error.message}`)
    } finally {
      setIsExporting(false)
    }
  }

  const grandTotal = filteredTotals.reduce((sum, user) => sum + user.total, 0)

  return (
    <div className="user-totals-page">
      <div className="page-header">
        <h2>� User Totals</h2>
        <p>View total amounts for each user across all entries</p>
      </div>

      <div className="user-totals-grid">
        {/* Controls Section */}
        <div className="controls-section">
          <div className="card">
            <h3>🔍 Search & Filter</h3>
            
            <input
              type="text"
              placeholder="Search by name or phone number..."
              value={searchTerm}
              onChange={e => setSearchTerm(e.target.value)}
              style={{ marginBottom: '15px', width: '100%' }}
            />

            <div className="form-group">
              <label>Sort by:</label>
              <select
                value={sortBy}
                onChange={e => setSortBy(e.target.value)}
                style={{ width: '100%' }}
              >
                <option value="name">Name (A-Z)</option>
                <option value="total_desc">Total Amount (High to Low)</option>
                <option value="total_asc">Total Amount (Low to High)</option>
              </select>
            </div>

            <button 
              onClick={loadUserTotals} 
              disabled={isLoading}
              style={{ width: '100%', marginTop: '10px' }}
            >
              {isLoading ? '🔄 Loading...' : '🔄 Refresh Data'}
            </button>
          </div>

          <div className="card">
            <h3>📊 Summary</h3>
            <div className="summary-stats">
              <div className="stat">
                <div className="stat-label">Total Users</div>
                <div className="stat-value">{filteredTotals.length}</div>
              </div>
              <div className="stat">
                <div className="stat-label">Grand Total</div>
                <div className="stat-value">LL {grandTotal.toFixed(2)}</div>
              </div>
            </div>
          </div>

          <div className="card">
            <h3>📄 Export</h3>
            <button 
              onClick={exportPdf}
              disabled={isExporting || filteredTotals.length === 0}
              style={{
                width: '100%',
                opacity: isExporting || filteredTotals.length === 0 ? 0.6 : 1,
                cursor: isExporting || filteredTotals.length === 0 ? 'not-allowed' : 'pointer'
              }}
            >
              {isExporting ? '📄 Exporting...' : '📄 Export PDF'}
            </button>
            {filteredTotals.length === 0 && (
              <p style={{ fontSize: '0.8em', color: '#666', marginTop: '5px' }}>
                No data to export
              </p>
            )}
          </div>
        </div>

        {/* Results Section */}
        <div className="results-section">
          <div className="card">
            <h3>👥 User Totals ({filteredTotals.length})</h3>
            
            {isLoading ? (
              <div style={{ textAlign: 'center', padding: '40px', color: '#666' }}>
                <div style={{ fontSize: '2em', marginBottom: '10px' }}>🔄</div>
                <div>Loading user totals...</div>
              </div>
            ) : filteredTotals.length > 0 ? (
              <div className="totals-table">
                <table>
                  <thead>
                    <tr>
                      <th>User</th>
                      <th>Phone</th>
                      <th>Entries Count</th>
                      <th>Total Amount</th>
                    </tr>
                  </thead>
                  <tbody>
                    {filteredTotals.map(user => (
                      <tr key={user.id}>
                        <td>
                          <div className="user-info">
                            <strong>{user.name}</strong>
                            <div className="user-id">ID: {user.id}</div>
                          </div>
                        </td>
                        <td>
                          {user.phone ? (
                            <span className="phone-number">📞 {user.phone}</span>
                          ) : (
                            <span className="no-phone">No phone</span>
                          )}
                        </td>
                        <td>
                          <span className="entries-count">{user.entriesCount}</span>
                        </td>
                        <td>
                          <span className={`total-amount ${user.total < 0 ? 'negative' : 'positive'}`}>
                            LL {user.total >= 0 ? '+' : ''}{user.total.toFixed(2)}
                          </span>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            ) : (
              <div className="no-results">
                <p>📭 No users found</p>
                {searchTerm ? (
                  <p>Try adjusting your search term</p>
                ) : (
                  <p>No users with transactions exist</p>
                )}
              </div>
            )}
          </div>
        </div>
      </div>

      <style jsx>{`
        .user-totals-page {
          padding: 20px;
        }

        .page-header {
          margin-bottom: 20px;
        }

        .page-header h2 {
          margin: 0 0 5px 0;
          color: #333;
        }

        .page-header p {
          margin: 0;
          color: #666;
          font-size: 0.9em;
        }

        .user-totals-grid {
          display: grid;
          grid-template-columns: 300px 1fr;
          gap: 20px;
        }

        .controls-section {
          display: flex;
          flex-direction: column;
          gap: 15px;
        }

        .summary-stats {
          display: flex;
          flex-direction: column;
          gap: 15px;
        }

        .stat {
          text-align: center;
        }

        .stat-label {
          font-size: 0.8em;
          color: #666;
          margin-bottom: 5px;
        }

        .stat-value {
          font-size: 1.2em;
          font-weight: bold;
          color: #333;
        }

        .totals-table {
          overflow-x: auto;
        }

        .totals-table table {
          width: 100%;
          border-collapse: collapse;
        }

        .totals-table th,
        .totals-table td {
          padding: 12px;
          text-align: left;
          border-bottom: 1px solid #eee;
        }

        .totals-table th {
          background-color: #f8f9fa;
          font-weight: 600;
          color: #333;
        }

        .user-info strong {
          display: block;
          font-size: 1em;
        }

        .user-id {
          font-size: 0.8em;
          color: #666;
        }

        .phone-number {
          color: #007bff;
        }

        .no-phone {
          color: #999;
          font-style: italic;
        }

        .entries-count {
          font-weight: 600;
          color: #666;
        }

        .total-amount {
          font-weight: bold;
          font-size: 1.1em;
        }

        .total-amount.positive {
          color: #28a745;
        }

        .total-amount.negative {
          color: #dc3545;
        }

        .no-results {
          text-align: center;
          padding: 40px;
          color: #666;
        }

        @media (max-width: 768px) {
          .user-totals-grid {
            grid-template-columns: 1fr;
          }
          
          .controls-section {
            order: 2;
          }
          
          .results-section {
            order: 1;
          }
        }
      `}</style>
    </div>
  )
}