const { contextBridge, ipcRenderer } = require('electron')

console.log('🔄 Preload script starting to load...')

// Check if we're in the right environment
if (!contextBridge) {
    console.error('❌ contextBridge not available!')
} else {
    console.log('✅ contextBridge is available')
}
if (!ipcRenderer) {
    console.error('❌ ipcRenderer not available!')
} else {
    console.log('✅ ipcRenderer is available')
}

contextBridge.exposeInMainWorld('api', {
    // Accounts
    listAccounts: () => ipcRenderer.invoke('accounts:list'),
    createAccount: (payload) => ipcRenderer.invoke('accounts:create', payload),
    updateAccount: (id, payload) => ipcRenderer.invoke('accounts:update', { id, payload }),
    deleteAccount: (id) => ipcRenderer.invoke('accounts:delete', id),

    // Packages
    listPackages: () => ipcRenderer.invoke('packages:list'),
    createPackage: (payload) => ipcRenderer.invoke('packages:create', payload),
    updatePackage: (id, payload) => ipcRenderer.invoke('packages:update', { id, payload }),
    deletePackage: (id) => ipcRenderer.invoke('packages:delete', id),

    // Entries
    listEntries: (filters) => ipcRenderer.invoke('entries:list', filters),
    createEntry: (payload) => ipcRenderer.invoke('entries:create', payload),
    deleteEntry: (id) => ipcRenderer.invoke('entries:delete', id),

    // Reports
    exportPdf: (report) => ipcRenderer.invoke('report:export', report),

    // Price Groups
    listPriceGroups: () => ipcRenderer.invoke('priceGroups:list'),
    createPriceGroup: (payload) => ipcRenderer.invoke('priceGroups:create', payload),
    updatePriceGroup: (id, payload) => ipcRenderer.invoke('priceGroups:update', { id, payload }),
    deletePriceGroup: (id) => ipcRenderer.invoke('priceGroups:delete', id),

    // Window Controls
    windowMinimize: () => ipcRenderer.invoke('window:minimize'),
    windowMaximize: () => ipcRenderer.invoke('window:maximize'),
    windowClose: () => ipcRenderer.invoke('window:close'),
    windowIsMaximized: () => ipcRenderer.invoke('window:isMaximized'),

    // Authentication
    getLoginState: () => ipcRenderer.invoke('auth:getLoginState'),
    saveLoginState: (isLoggedIn) => ipcRenderer.invoke('auth:saveLoginState', isLoggedIn),
    clearLoginState: () => ipcRenderer.invoke('auth:clearLoginState'),
})

console.log('✅ API successfully exposed to main world!')
console.log('✅ window.api should now be available in the renderer process')