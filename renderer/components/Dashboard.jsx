import React, { useEffect, useMemo, useState } from 'react'
import DateRange from './DateRange.jsx'
import SearchableSelect from './SearchableSelect.jsx'
import PackageSelector from './PackageSelector.jsx'
import { format } from 'date-fns'

export default function Dashboard({ accounts: propAccounts, onAccountsChange }) {
  // Get today's date in YYYY-MM-DD format
  const getTodaysDate = () => {
    const today = new Date()
    return today.toISOString().split('T')[0]
  }

  const [filters, setFilters] = useState({ accountId: '', from: '', to: '' })
  const [data, setData] = useState({ rows: [], summary: { count: 0, total: 0 } })
  const [packages, setPackages] = useState([])
  const [accounts, setAccounts] = useState(propAccounts || [])
  const [isExporting, setIsExporting] = useState(false)
  const [entry, setEntry] = useState({ 
    account_id: '', 
    date: getTodaysDate(), 
    amount: '', 
    description: '',
    package_id: null
  })

  async function refresh() {
    if (!window.api) {
      console.error('API not available in refresh function')
      return
    }
    
    try {
      const f = {
        accountId: filters.accountId ? Number(filters.accountId) : null,
        from: filters.from || null,
        to: filters.to || null
      }
      const res = await window.api.listEntries(f)
      setData(res)
    } catch (error) {
      console.error('Error refreshing entries:', error)
    }
  }

  async function refreshPackages() {
    if (!window.api) {
      console.error('API not available in refreshPackages function')
      return
    }
    
    try {
      const packagesList = await window.api.listPackages()
      setPackages(packagesList)
    } catch (error) {
      console.error('Error refreshing packages:', error)
    }
  }

  async function refreshAccounts() {
    if (!window.api) {
      console.error('API not available in refreshAccounts function')
      return
    }
    
    try {
      const accountsList = await window.api.listAccounts()
      setAccounts(accountsList)
      onAccountsChange?.(accountsList) // Notify parent component
    } catch (error) {
      console.error('Error refreshing accounts:', error)
    }
  }

  useEffect(() => { refresh() }, [filters])
  
  useEffect(() => {
    refreshPackages()
    refreshAccounts()
  }, [])

  // Sync with prop changes
  useEffect(() => {
    if (propAccounts) {
      setAccounts(propAccounts)
    }
  }, [propAccounts])

  // Get packages filtered by the selected account's price group
  const availablePackages = useMemo(() => {
    if (!entry.account_id) return []
    
    const selectedAccount = accounts.find(acc => acc.id === Number(entry.account_id))
    if (!selectedAccount || !selectedAccount.price_group_id) return []
    
    return packages.filter(pkg => pkg.price_group_id === selectedAccount.price_group_id)
  }, [entry.account_id, packages, accounts])

  async function addEntry(e) {
    e.preventDefault()
    if (!entry.account_id || !entry.date || !entry.amount) return
    
    if (!window.api) {
      console.error('API not available in addEntry function')
      return
    }
    
    try {
      await window.api.createEntry({
        account_id: Number(entry.account_id),
        date: entry.date,
        amount: Number(entry.amount),
        description: entry.description || '',
        package_id: entry.package_id || null
      })
      setEntry({ 
        account_id: entry.account_id, 
        date: getTodaysDate(), 
        amount: '', 
        description: '',
        package_id: null
      })
      refresh()
      refreshAccounts() // Refresh accounts to get latest data
    } catch (error) {
      console.error('Error adding entry:', error)
    }
  }

  async function removeEntry(id) {
    if (!window.api) {
      console.error('API not available in removeEntry function')
      return
    }
    
    try {
      await window.api.deleteEntry(id)
      refresh()
    } catch (error) {
      console.error('Error removing entry:', error)
    }
  }

  async function exportPdf() {
    if (!window.api) {
      console.error('API not available in exportPdf function')
      alert('Export not available - API not loaded')
      return
    }
    
    setIsExporting(true)
    
    try {
      const title = 'Accounts Report'  // Use English title to avoid encoding issues
      const period = `${filters.from || 'All'} to ${filters.to || 'All'}`  // Use "to" instead of arrow
      
      console.log('Exporting PDF with data:', { 
        title, 
        period, 
        rowsCount: data.rows.length, 
        summary: data.summary 
      })
      
      const result = await window.api.exportPdf({ 
        title, 
        period, 
        rows: data.rows, 
        summary: data.summary 
      })
      
      console.log('Export result:', result)
      
      if (result.canceled) {
        console.log('Export canceled by user')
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

  function sendWhatsAppMessage() {
    if (!entry.account_id) return
    
    const selectedAccount = accounts.find(acc => acc.id === Number(entry.account_id))
    if (!selectedAccount || !selectedAccount.phone) {
      alert('Selected account does not have a phone number')
      return
    }

    // Calculate the account's total balance from the data
    const accountEntries = data.rows.filter(row => row.account_name === selectedAccount.name)
    const balance = accountEntries.reduce((sum, row) => sum + Number(row.amount || 0), 0)
    
    // Create the WhatsApp message
    const message = `*Hayek Telecom - Account Statement*

Dear ${selectedAccount.name},

Your current account balance is: *LL ${balance.toFixed(2)}*

Thank you for choosing Hayek Telecom.

Best regards,
Hayek Telecom Team`

    // Create WhatsApp URL
    const phoneNumber = selectedAccount.phone.replace(/\D/g, '') // Remove non-digits
    const encodedMessage = encodeURIComponent(message)
    const whatsappUrl = `whatsapp://send?phone=${phoneNumber}&text=${encodedMessage}`
    
    // Open WhatsApp
    window.open(whatsappUrl, '_blank')
  }

  const totalFmt = useMemo(() => `LL ${Number(data.summary.total || 0).toFixed(2)}`, [data.summary])

  return (
    <div className="grid">
      <div className="sidebar">
        <div className="card">
          <h3>Add Entry (تسجيل عملية)</h3>
          <SearchableSelect
            options={accounts}
            value={entry.account_id}
            onChange={(accountId) => setEntry({ ...entry, account_id: accountId || '', package_id: null, amount: accountId ? entry.amount : '' })}
            placeholder="Search by name or phone number..."
            displayKey="name"
            valueKey="id"
            searchKeys={['name', 'phone']}
          />
          <input type="date" value={entry.date} onChange={e=>setEntry({ ...entry, date: e.target.value })} />
          
          <button 
            type="button" 
            onClick={() => { refreshAccounts(); refreshPackages(); }}
            style={{ 
              background: '#17a2b8', 
              color: 'white', 
              border: 'none', 
              borderRadius: '3px', 
              padding: '5px 10px', 
              fontSize: '0.8em',
              marginBottom: '10px'
            }}
          >
            🔄 Refresh Data
          </button>
          
          {entry.account_id && (
            <div>
              <label style={{ fontSize: '0.9em', color: '#666', marginBottom: '5px', display: 'block' }}>
                Package (optional):
              </label>
              {availablePackages.length > 0 ? (
                <PackageSelector
                  packages={availablePackages.map(pkg => ({
                    ...pkg,
                    name: `${pkg.name} - LL ${pkg.price}`
                  }))}
                  value={entry.package_id}
                  onChange={(packageId, packagePrice) => {
                    setEntry({ 
                      ...entry, 
                      package_id: packageId,
                      amount: packagePrice > 0 ? packagePrice.toString() : entry.amount
                    })
                  }}
                  placeholder="Select package (optional)..."
                />
              ) : (
                <div style={{ 
                  padding: '10px', 
                  background: '#f8f9fa', 
                  border: '1px solid #dee2e6', 
                  borderRadius: '5px',
                  fontSize: '0.9em',
                  color: '#6c757d'
                }}>
                  {packages.length === 0 
                    ? "No packages created yet" 
                    : "This account has no price group assigned or no packages in its price group"
                  }
                </div>
              )}
            </div>
          )}
          
          <input 
            type="number" 
            step="0.01" 
            placeholder="Amount in LL (use - for negative)" 
            value={entry.amount} 
            onChange={e=>setEntry({ ...entry, amount: e.target.value })} 
          />
          <input placeholder="Description" value={entry.description} onChange={e=>setEntry({ ...entry, description: e.target.value })} />
          <button onClick={addEntry}>Add</button>
          
          {entry.account_id && (
            <button 
              onClick={sendWhatsAppMessage} 
              style={{
                marginTop: '10px',
                background: '#25D366',
                color: 'white',
                border: 'none',
                borderRadius: '5px',
                padding: '10px',
                cursor: 'pointer'
              }}
            >
              📱 Send WhatsApp Message
            </button>
          )}
        </div>

        <div className="card">
          <h3>Filters</h3>
          <label>
            Account:
            <SearchableSelect
              options={[{ id: '', name: 'All' }, ...accounts]}
              value={filters.accountId}
              onChange={(accountId) => setFilters({ ...filters, accountId: accountId || '' })}
              placeholder="Search accounts by name or phone..."
              displayKey="name"
              valueKey="id"
              searchKeys={['name', 'phone']}
              allowClear={false}
            />
          </label>
          <DateRange from={filters.from} to={filters.to} onChange={rng => setFilters({ ...filters, ...rng })} />
          <button onClick={refresh}>Apply</button>
          <button onClick={() => setFilters({ accountId: '', from: '', to: '' })}>Reset</button>
        </div>

        <div className="card">
          <h3>Export</h3>
          <button 
            onClick={exportPdf}
            disabled={isExporting || data.rows.length === 0}
            style={{
              opacity: isExporting || data.rows.length === 0 ? 0.6 : 1,
              cursor: isExporting || data.rows.length === 0 ? 'not-allowed' : 'pointer'
            }}
          >
            {isExporting ? '📄 Exporting...' : '📄 Export PDF'}
          </button>
          {data.rows.length === 0 && (
            <p style={{ fontSize: '0.8em', color: '#666', marginTop: '5px' }}>
              No data to export
            </p>
          )}
        </div>
      </div>

      <div className="content">
        <div className="kpis">
          <div className="kpi"><div className="kpi-label">Entries</div><div className="kpi-value">{data.summary.count}</div></div>
          <div className="kpi"><div className="kpi-label">Total Amount</div><div className="kpi-value">{totalFmt}</div></div>
        </div>

        <div className="card">
          <h3>Activity</h3>
          <table>
            <thead>
              <tr>
                <th>Date</th>
                <th>Account</th>
                <th>Package</th>
                <th>Amount</th>
                <th>Description</th>
                <th></th>
              </tr>
            </thead>
            <tbody>
              {data.rows.map(r => (
                <tr key={r.id}>
                  <td>{r.date}</td>
                  <td>{r.account_name}</td>
                  <td>{r.package_name || '-'}</td>
                  <td className={Number(r.amount) < 0 ? 'negative-amount' : 'positive-amount'}>
                    LL {Number(r.amount) >= 0 ? '+' : ''}{Number(r.amount).toFixed(2)}
                  </td>
                  <td>{r.description}</td>
                  <td><button className="danger" onClick={() => removeEntry(r.id)}>Delete</button></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  )
}