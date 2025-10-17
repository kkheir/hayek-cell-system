import React, { useState, useEffect } from 'react'

export default function SearchableSelect({ 
  options = [], 
  value, 
  onChange, 
  placeholder = "Select option...",
  displayKey = "name",
  valueKey = "id",
  searchKeys = null, // Array of keys to search in, if null uses displayKey only
  allowClear = true,
  disabled = false
}) {
  const [search, setSearch] = useState('')
  const [showDropdown, setShowDropdown] = useState(false)
  const [selectedOption, setSelectedOption] = useState(null)

  const filteredOptions = options.filter(option => {
    const searchTerm = search.toLowerCase()
    
    // If searchKeys is provided, search in multiple fields
    if (searchKeys && Array.isArray(searchKeys)) {
      return searchKeys.some(key => {
        const fieldValue = option[key] || ''
        return fieldValue.toString().toLowerCase().includes(searchTerm)
      })
    }
    
    // Default behavior: search only in displayKey
    const displayValue = option[displayKey] || ''
    return displayValue.toLowerCase().includes(searchTerm)
  })

  useEffect(() => {
    if (value !== null && value !== undefined && value !== '') {
      const option = options.find(o => o[valueKey] === value)
      setSelectedOption(option)
      setSearch(option ? option[displayKey] : '')
    } else {
      setSelectedOption(null)
      setSearch('')
    }
  }, [value, options, displayKey, valueKey])

  function selectOption(option) {
    setSelectedOption(option)
    setSearch(option[displayKey])
    setShowDropdown(false)
    onChange(option[valueKey])
  }

  function clearSelection() {
    setSelectedOption(null)
    setSearch('')
    setShowDropdown(false)
    onChange(null)
  }

  function handleInputChange(e) {
    setSearch(e.target.value)
    setShowDropdown(true)
  }

  function handleFocus() {
    if (!disabled) {
      setShowDropdown(true)
    }
  }

  function handleBlur() {
    // Delay closing to allow clicking on dropdown items
    setTimeout(() => setShowDropdown(false), 150)
  }

  return (
    <div className="searchable-select">
      <div className="search-container">
        <input
          type="text"
          placeholder={placeholder}
          value={search}
          onChange={handleInputChange}
          onFocus={handleFocus}
          onBlur={handleBlur}
          disabled={disabled}
        />
        {allowClear && selectedOption && !disabled && (
          <button 
            type="button" 
            className="clear-btn"
            onClick={clearSelection}
          >
            ×
          </button>
        )}
      </div>
      
      {showDropdown && !disabled && (
        <div className="dropdown">
          {filteredOptions.length > 0 ? (
            filteredOptions.map(option => (
              <div
                key={option[valueKey]}
                className="dropdown-item"
                onClick={() => selectOption(option)}
              >
                <div className="option-content">
                  <span className="option-name">{option[displayKey]}</span>
                  {option.phone && (
                    <span className="option-phone">📞 {option.phone}</span>
                  )}
                  {option.price !== undefined && (
                    <span className="option-price">LL{Number(option.price).toFixed(2)}</span>
                  )}
                </div>
              </div>
            ))
          ) : (
            <div className="dropdown-item no-results">
              No options found
            </div>
          )}
        </div>
      )}
      
      {selectedOption && (
        <div className="selected-info">
          Selected: {selectedOption[displayKey]}
          {selectedOption.price !== undefined && ` - LL${Number(selectedOption.price).toFixed(2)}`}
        </div>
      )}
    </div>
  )
}