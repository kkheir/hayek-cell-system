import React, { useState } from 'react'

export default function PriceGroupForm({ onSaved }) {
  const [form, setForm] = useState({ name: '', description: '' })

  async function submit(e) {
    e.preventDefault()
    if (!form.name.trim()) return
    
    if (!window.api) {
      alert('API not available - make sure you\'re running in Electron')
      return
    }
    
    try {
      await window.api.createPriceGroup({
        name: form.name,
        description: form.description || ''
      })
      setForm({ name: '', description: '' })
      onSaved?.()
    } catch (error) {
      console.error('Error creating price group:', error)
      alert('Error creating price group: ' + error.message)
    }
  }

  return (
    <form className="card" onSubmit={submit}>
      <h3>إضافة مجموعة أسعار جديدة — Add Price Group</h3>
      <input 
        placeholder="Price Group Name" 
        value={form.name} 
        onChange={e=>setForm({ ...form, name: e.target.value })} 
        required
      />
      <textarea 
        placeholder="Description (optional)" 
        value={form.description} 
        onChange={e=>setForm({ ...form, description: e.target.value })} 
        rows="2"
      />
      <button type="submit">Save Price Group</button>
    </form>
  )
}