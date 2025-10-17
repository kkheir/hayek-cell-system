import React, { useState, useEffect } from 'react'
import PriceGroupSelector from './PriceGroupSelector.jsx'
import SearchableSelect from './SearchableSelect.jsx'

function EditUserForm({ user, priceGroups, onSave, onCancel }) {
  const [form, setForm] = useState({
    name: user.name,
    phone: user.phone || '',
    notes: user.notes || '',
    priceGroupId: user.price_group_id || ''
  })

  function handleSubmit(e) {
    e.preventDefault()
    if (form.name.trim()) {
      onSave({
        name: form.name,
        phone: form.phone,
        notes: form.notes,
        price_group_id: form.priceGroupId || null
      })
    }
  }

  return (
    <tr>
      <td colSpan="5" style={{ padding: '20px', background: '#f8f9fa' }}>
        <form onSubmit={handleSubmit} style={{ maxWidth: '500px' }}>
          <h4>Edit User: {user.name}</h4>
          <div style={{ marginBottom: '10px' }}>
            <input 
              type="text"
              placeholder="Full Name"
              value={form.name}
              onChange={(e) => setForm({ ...form, name: e.target.value })}
              required
              style={{ width: '100%', marginBottom: '10px' }}
            />
            <input 
              type="tel"
              placeholder="Phone Number"
              value={form.phone}
              onChange={(e) => setForm({ ...form, phone: e.target.value })}
              style={{ width: '100%', marginBottom: '10px' }}
            />
            <PriceGroupSelector
              priceGroups={priceGroups}
              value={form.priceGroupId}
              onChange={(priceGroupId) => setForm({ ...form, priceGroupId: priceGroupId || '' })}
              placeholder="Select price group (optional)"
              allowClear={true}
            />
            <textarea 
              placeholder="Notes"
              value={form.notes}
              onChange={(e) => setForm({ ...form, notes: e.target.value })}
              style={{ width: '100%', marginTop: '10px', minHeight: '60px' }}
            />
          </div>
          <div>
            <button 
              type="submit" 
              style={{ marginRight: '10px', background: '#28a745', color: 'white', border: 'none', padding: '8px 15px', borderRadius: '4px' }}
            >
              💾 Save Changes
            </button>
            <button 
              type="button" 
              onClick={onCancel}
              style={{ background: '#6c757d', color: 'white', border: 'none', padding: '8px 15px', borderRadius: '4px' }}
            >
              Cancel
            </button>
          </div>
        </form>
      </td>
    </tr>
  )
}

export default function UserManagementPage() {
  const [form, setForm] = useState({ name: '', phone: '', notes: '', priceGroupId: '' })
  const [priceGroups, setPriceGroups] = useState([])
  const [accounts, setAccounts] = useState([])
  const [searchTerm, setSearchTerm] = useState('')
  const [selectedPriceGroupFilter, setSelectedPriceGroupFilter] = useState('')
  const [editingUserId, setEditingUserId] = useState(null)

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
    } catch (error) {
      console.error('Error creating account:', error)
      alert('Error creating account: ' + error.message)
    }
  }

  async function deleteAccount(accountId, accountName) {
    if (!window.confirm(`Are you sure you want to delete user "${accountName}"? This will also delete all entries for this user.`)) {
      return
    }

    try {
      await window.api.deleteAccount(accountId)
      refreshAccounts()
    } catch (error) {
      console.error('Error deleting account:', error)
      alert('Error deleting account: ' + error.message)
    }
  }

  async function updateAccount(accountId, data) {
    if (!window.api) {
      alert('API not available - make sure you\'re running in Electron')
      return
    }

    try {
      await window.api.updateAccount(accountId, data)
      refreshAccounts()
      setEditingUserId(null)
    } catch (error) {
      console.error('Error updating account:', error)
      alert('Error updating account: ' + error.message)
    }
  }

  // Filter accounts based on search term and price group
  const filteredAccounts = accounts.filter(account => {
    const matchesSearch = account.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
                         (account.phone && account.phone.includes(searchTerm))
    const matchesPriceGroup = !selectedPriceGroupFilter || 
                             account.price_group_id === Number(selectedPriceGroupFilter)
    return matchesSearch && matchesPriceGroup
  })

  const getPriceGroupName = (priceGroupId) => {
    const group = priceGroups.find(g => g.id === priceGroupId)
    return group ? group.name : 'No price group'
  }

  return (
    <div className="user-management-page">
      <div className="page-header">
        <h2>👥 User Management</h2>
        <p>Manage user accounts, phone numbers, and price group assignments</p>
      </div>

      <div className="user-management-grid">
        {/* Left Sidebar - Add New User Form */}
        <div className="user-form-section">
          <form className="card" onSubmit={submit}>
            <h3>➕ Add New User</h3>
            <input 
              placeholder="Full Name" 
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
            <button type="submit">💾 Save User</button>
          </form>
        </div>

        {/* Right Section - Users List */}
        <div className="users-list-section">
          <div className="card">
            <div className="users-header">
              <h3>👥 All Users ({filteredAccounts.length})</h3>
              
              {/* Filters */}
              <div className="users-filters">
                <input
                  type="text"
                  placeholder="🔍 Search by name or phone..."
                  value={searchTerm}
                  onChange={e => setSearchTerm(e.target.value)}
                  style={{ marginBottom: '10px', width: '100%' }}
                />
                
                <SearchableSelect
                  options={[{ id: '', name: 'All Price Groups' }, ...priceGroups]}
                  value={selectedPriceGroupFilter}
                  onChange={(priceGroupId) => setSelectedPriceGroupFilter(priceGroupId || '')}
                  placeholder="Filter by price group"
                  displayKey="name"
                  valueKey="id"
                  allowClear={true}
                />
              </div>
            </div>

            {/* Users Table */}
            <div className="users-table">
              {filteredAccounts.length > 0 ? (
                <div className="table-container">
                  <table>
                    <thead>
                      <tr>
                        <th>Name</th>
                        <th>Phone</th>
                        <th>Price Group</th>
                        <th>Notes</th>
                        <th>Actions</th>
                      </tr>
                    </thead>
                    <tbody>
                      {filteredAccounts.map(account => (
                        <React.Fragment key={account.id}>
                          <tr>
                            <td>
                              <div className="user-name">
                                <strong>{account.name}</strong>
                                <div className="user-id">ID: {account.id}</div>
                              </div>
                            </td>
                            <td>
                              {account.phone ? (
                                <div className="phone-number">
                                  📞 {account.phone}
                                </div>
                              ) : (
                                <span className="no-phone">No phone</span>
                              )}
                            </td>
                            <td>
                              <span className="price-group-badge">
                                {getPriceGroupName(account.price_group_id)}
                              </span>
                            </td>
                            <td>
                              <div className="notes-cell">
                                {account.notes || <span className="no-notes">No notes</span>}
                              </div>
                            </td>
                            <td>
                              <button 
                                className="edit-btn"
                                onClick={() => setEditingUserId(account.id)}
                                title={`Edit user ${account.name}`}
                                style={{ marginRight: '5px', background: '#007bff', color: 'white', border: 'none', padding: '5px 10px', borderRadius: '3px', cursor: 'pointer' }}
                              >
                                ✏️ Edit
                              </button>
                              <button 
                                className="delete-btn"
                                onClick={() => deleteAccount(account.id, account.name)}
                                title={`Delete user ${account.name}`}
                                style={{ background: '#dc3545', color: 'white', border: 'none', padding: '5px 10px', borderRadius: '3px', cursor: 'pointer' }}
                              >
                                🗑️ Delete
                              </button>
                            </td>
                          </tr>
                          {editingUserId === account.id && (
                            <EditUserForm 
                              user={account}
                              priceGroups={priceGroups}
                              onSave={(data) => updateAccount(account.id, data)}
                              onCancel={() => setEditingUserId(null)}
                            />
                          )}
                        </React.Fragment>
                      ))}
                    </tbody>
                  </table>
                </div>
              ) : (
                <div className="no-users">
                  <p>📭 No users found</p>
                  {searchTerm || selectedPriceGroupFilter ? (
                    <p>Try adjusting your search filters</p>
                  ) : (
                    <p>Add your first user using the form on the left</p>
                  )}
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}