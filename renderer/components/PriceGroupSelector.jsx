import React from 'react'
import SearchableSelect from './SearchableSelect.jsx'

export default function PriceGroupSelector({ priceGroups, value, onChange, placeholder = "Select price group...", allowClear = true }) {
  return (
    <SearchableSelect
      options={priceGroups}
      value={value}
      onChange={onChange}
      placeholder={placeholder}
      displayKey="name"
      valueKey="id"
      allowClear={allowClear}
    />
  )
}