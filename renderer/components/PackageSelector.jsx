import React from 'react'
import SearchableSelect from './SearchableSelect.jsx'

export default function PackageSelector({ packages, value, onChange, placeholder = "Select package..." }) {
  function handleChange(packageId) {
    if (packageId) {
      const pkg = packages.find(p => p.id === packageId)
      onChange(packageId, pkg ? pkg.price : 0)
    } else {
      onChange(null, 0)
    }
  }

  return (
    <SearchableSelect
      options={packages}
      value={value}
      onChange={handleChange}
      placeholder={placeholder}
      displayKey="name"
      valueKey="id"
      allowClear={true}
    />
  )
}