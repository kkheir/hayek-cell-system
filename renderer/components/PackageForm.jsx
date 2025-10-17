import React, { useState } from 'react'

export default function PackageForm({ onSaved, priceGroupId = null, showPriceGroupSelection = false, priceGroups = [] }) {
  const [form, setForm] = useState({ name: '', price: '', priceGroupId: priceGroupId || '' })

  async function submit(e) {
    e.preventDefault()
    if (!form.name.trim()) return
    
    if (showPriceGroupSelection && !form.priceGroupId) {
      alert('Please select a price group')
      return
    }
    
    console.log('window.api:', window.api)
    if (!window.api) {
      alert('API not available - make sure you\'re running in Electron')
      return
    }
    
    try {
      await window.api.createPackage({
        name: form.name,
        price: Number(form.price) || 0,
        price_group_id: priceGroupId || form.priceGroupId
      })
      setForm({ name: '', price: '', priceGroupId: priceGroupId || '' })
      onSaved?.()
    } catch (error) {
      console.error('Error creating package:', error)
      alert('Error creating package: ' + error.message)
    }
  }

  return (
    <div className="package-form-container">
      {showPriceGroupSelection && (
        <div className="form-group">
          <label>Price Group:</label>
          <select 
            value={form.priceGroupId} 
            onChange={e=>setForm({ ...form, priceGroupId: e.target.value })}
            required
          >
            <option value="">Select price group...</option>
            {priceGroups.map(group => (
              <option key={group.id} value={group.id}>{group.name}</option>
            ))}
          </select>
        </div>
      )}
      
      <div className="form-group">
        <input 
          placeholder="Package Name" 
          value={form.name} 
          onChange={e=>setForm({ ...form, name: e.target.value })} 
          required
        />
      </div>
      
      <div className="form-group">
        <input 
          type="number" 
          step="0.01"
          placeholder="Price (LL)" 
          value={form.price} 
          onChange={e=>setForm({ ...form, price: e.target.value })} 
          required
        />
      </div>
      
      <button type="submit" onClick={submit}>Save Package</button>
    </div>
  )
}