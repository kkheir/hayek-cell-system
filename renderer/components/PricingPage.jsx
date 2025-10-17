import React, { useState, useEffect } from 'react'
import PriceGroupForm from './PriceGroupForm.jsx'
import PriceGroupSelector from './PriceGroupSelector.jsx'
import PackageForm from './PackageForm.jsx'

function EditPackageForm({ package: pkg, priceGroups, onSave, onCancel }) {
  const [form, setForm] = useState({
    name: pkg.name,
    price: pkg.price,
    price_group_id: pkg.price_group_id
  })

  function handleSubmit(e) {
    e.preventDefault()
    if (form.name.trim() && form.price >= 0) {
      onSave(form)
    }
  }

  return (
    <form onSubmit={handleSubmit}>
      <h4>Edit Package</h4>
      <input 
        type="text"
        value={form.name}
        onChange={(e) => setForm({ ...form, name: e.target.value })}
        placeholder="Package name"
        required
      />
      <input 
        type="number"
        step="0.01"
        value={form.price}
        onChange={(e) => setForm({ ...form, price: e.target.value })}
        placeholder="Price"
        required
      />
      <select 
        value={form.price_group_id}
        onChange={(e) => setForm({ ...form, price_group_id: Number(e.target.value) })}
        required
      >
        {priceGroups.map(group => (
          <option key={group.id} value={group.id}>{group.name}</option>
        ))}
      </select>
      <div style={{ marginTop: '10px' }}>
        <button type="submit" style={{ marginRight: '5px', background: '#28a745', color: 'white' }}>
          Save
        </button>
        <button type="button" onClick={onCancel}>
          Cancel
        </button>
      </div>
    </form>
  )
}

function EditPriceGroupForm({ group, onSave, onCancel }) {
  const [form, setForm] = useState({
    name: group.name,
    description: group.description || ''
  })

  function handleSubmit(e) {
    e.preventDefault()
    if (form.name.trim()) {
      onSave(form)
    }
  }

  return (
    <form onSubmit={handleSubmit}>
      <input 
        type="text"
        value={form.name}
        onChange={(e) => setForm({ ...form, name: e.target.value })}
        placeholder="Price group name"
        required
      />
      <textarea 
        value={form.description}
        onChange={(e) => setForm({ ...form, description: e.target.value })}
        placeholder="Description (optional)"
      />
      <div style={{ marginTop: '10px' }}>
        <button type="submit" style={{ marginRight: '5px', background: '#28a745', color: 'white' }}>
          Save
        </button>
        <button type="button" onClick={onCancel}>
          Cancel
        </button>
      </div>
    </form>
  )
}

export default function PricingPage() {
  const [priceGroups, setPriceGroups] = useState([])
  const [packages, setPackages] = useState([])
  const [selectedPriceGroup, setSelectedPriceGroup] = useState(null)
  const [editingPackage, setEditingPackage] = useState(null)
  const [editingPriceGroup, setEditingPriceGroup] = useState(null)

  async function refreshPriceGroups() {
    if (!window.api) return
    
    try {
      const groups = await window.api.listPriceGroups()
      setPriceGroups(groups)
    } catch (error) {
      console.error('Error refreshing price groups:', error)
    }
  }

  async function refreshPackages() {
    if (!window.api) return
    
    try {
      const pkgs = await window.api.listPackages()
      setPackages(pkgs)
    } catch (error) {
      console.error('Error refreshing packages:', error)
    }
  }

  useEffect(() => {
    refreshPriceGroups()
    refreshPackages()
  }, [])

  async function deletePriceGroup(id) {
    if (!window.api) return
    
    if (confirm('Are you sure you want to delete this price group? All packages in this group will also be deleted.')) {
      try {
        await window.api.deletePriceGroup(id)
        refreshPriceGroups()
        refreshPackages()
        if (selectedPriceGroup === id) {
          setSelectedPriceGroup(null)
        }
      } catch (error) {
        console.error('Error deleting price group:', error)
        alert('Error deleting price group: ' + error.message)
      }
    }
  }

  async function deletePackage(id) {
    if (!window.api) return
    
    if (confirm('Are you sure you want to delete this package?')) {
      try {
        await window.api.deletePackage(id)
        refreshPackages()
      } catch (error) {
        console.error('Error deleting package:', error)
        alert('Error deleting package: ' + error.message)
      }
    }
  }

  async function updatePackage(id, data) {
    if (!window.api) return
    
    try {
      await window.api.updatePackage(id, data)
      refreshPackages()
      setEditingPackage(null)
    } catch (error) {
      console.error('Error updating package:', error)
      alert('Error updating package: ' + error.message)
    }
  }

  async function updatePriceGroup(id, data) {
    if (!window.api) return
    
    try {
      await window.api.updatePriceGroup(id, data)
      refreshPriceGroups()
      setEditingPriceGroup(null)
    } catch (error) {
      console.error('Error updating price group:', error)
      alert('Error updating price group: ' + error.message)
    }
  }

  const filteredPackages = selectedPriceGroup 
    ? packages.filter(pkg => pkg.price_group_id === selectedPriceGroup)
    : []

  const selectedGroupInfo = priceGroups.find(group => group.id === selectedPriceGroup)

  return (
    <div className="pricing-page">
      <div className="pricing-header">
        <h1>إدارة الأسعار — Pricing Management</h1>
      </div>
      
      <div className="pricing-grid">
        <div className="pricing-sidebar">
          <PriceGroupForm onSaved={refreshPriceGroups} />
          
          <div className="card">
            <h3>Price Groups</h3>
            <div className="price-groups-list">
              {priceGroups.length > 0 ? (
                priceGroups.map(group => (
                  <div key={group.id}>
                    {editingPriceGroup === group.id ? (
                      <div className="editing-price-group card" style={{ margin: '10px 0', padding: '10px' }}>
                        <h4>Edit Price Group</h4>
                        <EditPriceGroupForm 
                          group={group}
                          onSave={(data) => updatePriceGroup(group.id, data)}
                          onCancel={() => setEditingPriceGroup(null)}
                        />
                      </div>
                    ) : (
                      <div 
                        className={`price-group-item ${selectedPriceGroup === group.id ? 'selected' : ''}`}
                        onClick={() => setSelectedPriceGroup(group.id)}
                      >
                        <div className="price-group-info">
                          <div className="price-group-name">{group.name}</div>
                          <div className="price-group-description">{group.description || 'No description'}</div>
                          <div className="price-group-count">
                            {packages.filter(pkg => pkg.price_group_id === group.id).length} packages
                          </div>
                        </div>
                        <div className="price-group-actions">
                          <button 
                            className="edit-btn small-btn"
                            onClick={(e) => {
                              e.stopPropagation()
                              setEditingPriceGroup(group.id)
                            }}
                            style={{ marginRight: '5px', background: '#007bff', color: 'white' }}
                          >
                            Edit
                          </button>
                          <button 
                            className="danger small-btn"
                            onClick={(e) => {
                              e.stopPropagation()
                              deletePriceGroup(group.id)
                            }}
                          >
                            ×
                          </button>
                        </div>
                      </div>
                    )}
                  </div>
                ))
              ) : (
                <p className="no-data">No price groups yet. Create one to get started.</p>
              )}
            </div>
          </div>
        </div>

        <div className="pricing-content">
          {selectedPriceGroup ? (
            <>
              <div className="card">
                <h3>Add Package to "{selectedGroupInfo?.name}"</h3>
                <PackageForm 
                  priceGroupId={selectedPriceGroup}
                  onSaved={refreshPackages}
                />
              </div>

              <div className="card">
                <h3>Packages in "{selectedGroupInfo?.name}"</h3>
                {filteredPackages.length > 0 ? (
                  <div className="packages-table">
                    <div className="table-header">
                      <div>Package Name</div>
                      <div>Price</div>
                      <div>Actions</div>
                    </div>
                    {filteredPackages.map(pkg => (
                      <div key={pkg.id}>
                        {editingPackage === pkg.id ? (
                          <div className="editing-package" style={{ margin: '10px 0', padding: '10px', border: '1px solid #ddd', borderRadius: '5px' }}>
                            <EditPackageForm 
                              package={pkg}
                              priceGroups={priceGroups}
                              onSave={(data) => updatePackage(pkg.id, data)}
                              onCancel={() => setEditingPackage(null)}
                            />
                          </div>
                        ) : (
                          <div className="table-row">
                            <div className="package-name">{pkg.name}</div>
                            <div className="package-price">LL{Number(pkg.price).toFixed(2)}</div>
                            <div className="package-actions">
                              <button 
                                className="edit-btn small-btn"
                                onClick={() => setEditingPackage(pkg.id)}
                                style={{ marginRight: '5px', background: '#007bff', color: 'white' }}
                              >
                                Edit
                              </button>
                              <button 
                                className="danger small-btn"
                                onClick={() => deletePackage(pkg.id)}
                              >
                                Delete
                              </button>
                            </div>
                          </div>
                        )}
                      </div>
                    ))}
                  </div>
                ) : (
                  <p className="no-data">No packages in this group yet. Add some above.</p>
                )}
              </div>
            </>
          ) : (
            <div className="card">
              <div className="empty-state">
                <h3>Select a Price Group</h3>
                <p>Choose a price group from the sidebar to view and manage its packages.</p>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  )
}