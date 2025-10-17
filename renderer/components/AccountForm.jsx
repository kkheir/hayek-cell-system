import React, { useState, useEffect } from 'react'
import PriceGroupSelector from './PriceGroupSelector.jsx'

export default function AccountForm({ onSaved }) {
  const [form, setForm] = useState({ name: '', phone: '', notes: '', priceGroupId: '' })
  const [priceGroups, setPriceGroups] = useState([])
  const [accounts, setAccounts] = useState([])

  async function refreshPriceGroups() {
    if (!window.api) return
    
    try {
      const groups = await window.api.listPriceGroups()
      setPriceGroups(groups)
    } catch (error) {
      console.error('Error refreshing price groups:', error)
    }
  }

  async function refreshAccounts() {
    if (!window.api) return
    
    try {
      const accountsList = await window.api.listAccounts()
      setAccounts(accountsList)
    } catch (error) {
      console.error('Error refreshing accounts:', error)
    }
  }

  useEffect(() => {
    refreshPriceGroups()
    refreshAccounts()
  }, [])

  async function submit(e) {
    e.preventDefault()
    if (!form.name.trim()) return
    
    console.log('window.api:', window.api)
    if (!window.api) {
      alert('API not available - make sure you\'re running in Electron')
      return
    }
    
    try {
      await window.api.createAccount({
        name: form.name,
        phone: form.phone,
        notes: form.notes,
        price_group_id: form.priceGroupId || null
      })
      setForm({ name: '', phone: '', notes: '', priceGroupId: '' })
      refreshAccounts()
      onSaved?.()
    } catch (error) {
      console.error('Error creating account:', error)
      alert('Error creating account: ' + error.message)
    }
  }

  async function deleteAccount(accountId, accountName) {
    if (!window.confirm(`Are you sure you want to delete account "${accountName}"? This will also delete all entries for this account.`)) {
      return
    }

    try {
      await window.api.deleteAccount(accountId)
      refreshAccounts()
      onSaved?.()
    } catch (error) {
      console.error('Error deleting account:', error)
      alert('Error deleting account: ' + error.message)
    }
  }

  return (
    <form className="card" onSubmit={submit}>
      <h3>إضافة حساب جديد — Add New Account</h3>
      <input 
        placeholder="Name" 
        value={form.name} 
        onChange={e=>setForm({ ...form, name: e.target.value })} 
        required
      />
      <input 
        placeholder="Phone Number" 
        value={form.phone} 
        onChange={e=>setForm({ ...form, phone: e.target.value })} 
        type="tel"
      />
      <div className="form-group">
        <label>Price Group (optional):</label>
        <PriceGroupSelector
          priceGroups={priceGroups}
          value={form.priceGroupId}
          onChange={(priceGroupId) => setForm({ ...form, priceGroupId: priceGroupId || '' })}
          placeholder="Select price group (optional)"
          allowClear={true}
        />
      </div>
      <textarea 
        placeholder="Notes" 
        value={form.notes} 
        onChange={e=>setForm({ ...form, notes: e.target.value })} 
      />
      <button type="submit">Save Account</button>

      {accounts.length > 0 && (
        <div style={{ marginTop: '20px' }}>
          <h4>Existing Accounts:</h4>
          <div style={{ maxHeight: '200px', overflowY: 'auto' }}>
            {accounts.map(account => (
              <div key={account.id} style={{ 
                display: 'flex', 
                justifyContent: 'space-between', 
                alignItems: 'center', 
                padding: '5px 0', 
                borderBottom: '1px solid #eee' 
              }}>
                <div>
                  <strong>{account.name}</strong>
                  {account.phone && <div style={{ fontSize: '0.9em', color: '#666' }}>📞 {account.phone}</div>}
                </div>
                <button 
                  type="button"
                  onClick={() => deleteAccount(account.id, account.name)}
                  style={{
                    background: '#dc3545',
                    color: 'white',
                    border: 'none',
                    borderRadius: '3px',
                    padding: '5px 10px',
                    cursor: 'pointer',
                    fontSize: '0.8em'
                  }}
                >
                  🗑️ Delete
                </button>
              </div>
            ))}
          </div>
        </div>
      )}
    </form>
  )
}