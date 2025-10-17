import { app, BrowserWindow, ipcMain, dialog } from 'electron'
import { join, dirname } from 'node:path'
import { fileURLToPath } from 'node:url'
import isDev from 'electron-is-dev'
import { initDb, getDb } from './db.js'
import { PDFDocument, StandardFonts, rgb } from 'pdf-lib'
import { writeFile } from 'node:fs/promises'

const __filename = fileURLToPath(import.meta.url)
const __dirname = dirname(__filename)

let mainWindow

async function createWindow() {
    await app.whenReady()

    try {
        initDb()
        console.log('Database initialized successfully')
    } catch (error) {
        console.error('Database initialization failed:', error)
    }

    const preloadPath = join(__dirname, 'preload.cjs')
    console.log('Preload script path:', preloadPath)

    // Check if preload file exists
    try {
        const fs = await import('node:fs')
        if (fs.existsSync(preloadPath)) {
            console.log('✅ Preload script file exists')
        } else {
            console.error('❌ Preload script file NOT found at:', preloadPath)
        }
    } catch (error) {
        console.error('Error checking preload script:', error)
    }

    mainWindow = new BrowserWindow({
        width: 1200,
        height: 800,
        minWidth: 800,
        minHeight: 600,
        show: false, // Don't show until ready
        frame: false, // Remove default window frame
        titleBarStyle: 'hidden',
        title: '🏦 Hayek Cell System - Accounts Dashboard',
        webPreferences: {
            preload: preloadPath,
            contextIsolation: true,
            nodeIntegration: false,
            sandbox: false,
            webSecurity: false // Allow loading local files and dev server
        }
    })

    // Show and focus window when ready
    mainWindow.once('ready-to-show', () => {
        mainWindow.show()
        mainWindow.focus()
        mainWindow.moveTop() // Bring to front
        mainWindow.setAlwaysOnTop(true)

        // Flash the taskbar to get attention
        mainWindow.flashFrame(true)

        // Keep on top for 5 seconds to ensure visibility
        setTimeout(() => {
            mainWindow.setAlwaysOnTop(false)
            mainWindow.flashFrame(false)
        }, 5000)
    })

    console.log('Electron window created successfully')

    const devUrl = process.env.VITE_DEV_SERVER_URL
    console.log('isDev:', isDev, 'devUrl:', devUrl)

    try {
        if (isDev && devUrl) {
            console.log('Loading dev URL:', devUrl)
            await mainWindow.loadURL(devUrl)
        } else {
            console.log('Loading production file')
            // Use app.getAppPath() for better path resolution in packaged app
            const appPath = app.getAppPath()
            const indexPath = join(appPath, 'dist', 'index.html')
            console.log('App path:', appPath)
            console.log('Index file path:', indexPath)

            // Check if the file exists
            const fs = await import('node:fs')
            if (fs.existsSync(indexPath)) {
                console.log('✅ Index file exists')
                await mainWindow.loadFile(indexPath)
            } else {
                console.error('❌ Index file NOT found at:', indexPath)
                // Fallback to alternative path
                const fallbackPath = join(__dirname, '..', 'dist', 'index.html')
                console.log('Trying fallback path:', fallbackPath)
                await mainWindow.loadFile(fallbackPath)
            }
        }
        console.log('URL loaded successfully')
    } catch (error) {
        console.error('Failed to load URL:', error)
        console.error('Error details:', error.message)
    }

    // Add event listeners for debugging
    mainWindow.webContents.on('did-finish-load', () => {
        console.log('Page finished loading')

        // Check if window.api is available in the renderer
        mainWindow.webContents.executeJavaScript(`
            console.log('🔍 Checking from main process:');
            console.log('window.api exists:', typeof window.api !== 'undefined');
            console.log('window.api value:', window.api);
            typeof window.api !== 'undefined'
        `).then(result => {
            console.log('✅ window.api is available in renderer:', result)
        }).catch(error => {
            console.error('❌ window.api check failed:', error)
        })
    })

    mainWindow.webContents.on('did-fail-load', (event, errorCode, errorDescription) => {
        console.error('Failed to load page:', errorCode, errorDescription)
    })

    // Listen for preload script errors
    mainWindow.webContents.on('preload-error', (event, preloadPath, error) => {
        console.error('❌ Preload script error:', error)
        console.error('❌ Preload path:', preloadPath)
    })

    // Listen for console messages from renderer process
    mainWindow.webContents.on('console-message', (event, level, message, line, sourceId) => {
        if (message.includes('Preload') || message.includes('window.api') || message.includes('✅') || message.includes('❌')) {
            console.log(`[RENDERER ${level}]: ${message}`)
        }
    })

    mainWindow.on('closed', () => {
        console.log('Main window closed')
        mainWindow = null
    })

    // macOS re-open behavior
    app.on('activate', () => {
        if (BrowserWindow.getAllWindows().length === 0) createWindow()
    })
}

app.on('ready', createWindow)
app.on('window-all-closed', () => { if (process.platform !== 'darwin') app.quit() })

// ============ IPC: Accounts ============
ipcMain.handle('accounts:list', () => {
    const db = getDb()
    const rows = db.prepare('SELECT * FROM accounts ORDER BY created_at DESC').all()
    return rows
})

ipcMain.handle('accounts:create', (_evt, payload) => {
    const db = getDb()
    const stmt = db.prepare('INSERT INTO accounts (name, phone, notes, price_group_id) VALUES (?, ?, ?, ?)')
    const info = stmt.run(payload.name, payload.phone ?? null, payload.notes ?? null, payload.price_group_id ?? null)
    return { id: info.lastInsertRowid }
})

ipcMain.handle('accounts:update', (_evt, { id, payload }) => {
    const db = getDb()
    const stmt = db.prepare('UPDATE accounts SET name=?, phone=?, notes=?, price_group_id=? WHERE id=?')
    stmt.run(payload.name, payload.phone ?? null, payload.notes ?? null, payload.price_group_id ?? null, id)
    return { ok: true }
})

ipcMain.handle('accounts:delete', (_evt, id) => {
    const db = getDb()
    db.prepare('DELETE FROM accounts WHERE id=?').run(id)
    return { ok: true }
})

// ============ IPC: Packages ============
ipcMain.handle('packages:list', () => {
    const db = getDb()
    const rows = db.prepare(`
        SELECT p.*, pg.name as price_group_name 
        FROM packages p 
        LEFT JOIN price_groups pg ON p.price_group_id = pg.id 
        ORDER BY pg.name ASC, p.name ASC
    `).all()
    return rows
})

ipcMain.handle('packages:create', (_evt, payload) => {
    const db = getDb()
    const stmt = db.prepare('INSERT INTO packages (name, price, price_group_id) VALUES (?, ?, ?)')
    const info = stmt.run(payload.name, payload.price ?? 0, payload.price_group_id)
    return { id: info.lastInsertRowid }
})

ipcMain.handle('packages:update', (_evt, { id, payload }) => {
    const db = getDb()
    const stmt = db.prepare('UPDATE packages SET name=?, price=?, price_group_id=? WHERE id=?')
    stmt.run(payload.name, payload.price ?? 0, payload.price_group_id, id)
    return { ok: true }
})

ipcMain.handle('packages:delete', (_evt, id) => {
    const db = getDb()
    db.prepare('DELETE FROM packages WHERE id=?').run(id)
    return { ok: true }
})

// ============ IPC: Price Groups ============
ipcMain.handle('priceGroups:list', () => {
    const db = getDb()
    const rows = db.prepare('SELECT * FROM price_groups ORDER BY name ASC').all()
    return rows
})

ipcMain.handle('priceGroups:create', (_evt, payload) => {
    const db = getDb()
    const stmt = db.prepare('INSERT INTO price_groups (name, description) VALUES (?, ?)')
    const info = stmt.run(payload.name, payload.description ?? null)
    return { id: info.lastInsertRowid }
})

ipcMain.handle('priceGroups:update', (_evt, { id, payload }) => {
    const db = getDb()
    const stmt = db.prepare('UPDATE price_groups SET name=?, description=? WHERE id=?')
    stmt.run(payload.name, payload.description ?? null, id)
    return { ok: true }
})

ipcMain.handle('priceGroups:delete', (_evt, id) => {
    const db = getDb()
    db.prepare('DELETE FROM price_groups WHERE id=?').run(id)
    return { ok: true }
})

// ============ IPC: Entries (date tracking) ============
ipcMain.handle('entries:list', (_evt, { accountId = null, from = null, to = null } = {}) => {
    const db = getDb()
    const conds = []
    const params = {}
    if (accountId) { conds.push('e.account_id = @accountId'); params.accountId = accountId }
    if (from) { conds.push('date(e.date) >= date(@from)'); params.from = from }
    if (to) { conds.push('date(e.date) <= date(@to)'); params.to = to }
    const where = conds.length ? `WHERE ${conds.join(' AND ')}` : ''

    const rows = db.prepare(
        `SELECT e.*, a.name as account_name, p.name as package_name, p.price as package_price
     FROM entries e 
     LEFT JOIN accounts a ON a.id=e.account_id
     LEFT JOIN packages p ON p.id=e.package_id
     ${where}
     ORDER BY date(e.date) DESC, e.id DESC`
    ).all(params)

    const summary = db.prepare(
        `SELECT COUNT(*) as count, COALESCE(SUM(amount),0) as total
     FROM entries e ${where}`
    ).get(params)

    return { rows, summary }
})

ipcMain.handle('entries:create', (_evt, payload) => {
    const db = getDb()
    const stmt = db.prepare('INSERT INTO entries (account_id, date, amount, description, package_id) VALUES (@account_id, @date, @amount, @description, @package_id)')
    const info = stmt.run(payload)
    return { id: info.lastInsertRowid }
})

ipcMain.handle('entries:delete', (_evt, id) => {
    const db = getDb()
    db.prepare('DELETE FROM entries WHERE id=?').run(id)
    return { ok: true }
})

// ============ IPC: PDF Export ============
ipcMain.handle('report:export', async (_evt, { title, period, rows, summary }) => {
    try {
        // Function to clean text and remove non-ASCII characters
        const cleanText = (text) => {
            if (!text) return ''
            return String(text)
                .replace(/[^\x00-\x7F]/g, '') // Remove non-ASCII characters
                .replace(/[""'']/g, '"')      // Replace fancy quotes
                .replace(/[–—]/g, '-')        // Replace en/em dashes
                .replace(/…/g, '...')         // Replace ellipsis
                .replace(/→/g, ' to ')        // Replace arrow
                .trim()
        }

        const { canceled, filePath } = await dialog.showSaveDialog(mainWindow, {
            title: 'Export PDF',
            defaultPath: `report-${Date.now()}.pdf`,
            filters: [{ name: 'PDF', extensions: ['pdf'] }]
        })
        if (canceled || !filePath) return { canceled: true }

        const pdfDoc = await PDFDocument.create()
        let page = pdfDoc.addPage([595.28, 841.89]) // A4 portrait
        const font = await pdfDoc.embedFont(StandardFonts.Helvetica)
        const fontBold = await pdfDoc.embedFont(StandardFonts.HelveticaBold)

        let y = 800
        const left = 40
        const lineHeight = 14
        const pageMargin = 60

        // Convert Arabic title to English to avoid encoding issues
        const safeTitle = title?.includes('تقرير') ? 'Accounts Report' : (title || 'Accounts Report')
        const safePeriod = cleanText(period)

        // Header
        page.drawText(cleanText(safeTitle), { x: left, y, size: 18, font: fontBold, color: rgb(0, 0, 0) })
        y -= 30

        page.drawText(`Period: ${safePeriod}`, { x: left, y, size: 12, font, color: rgb(0.3, 0.3, 0.3) })
        y -= 25

        // Summary
        page.drawText(`Total Entries: ${summary?.count ?? 0}`, { x: left, y, size: 11, font })
        y -= 16
        page.drawText(`Total Amount: LL ${Number(summary?.total ?? 0).toFixed(2)}`, { x: left, y, size: 11, font })
        y -= 30

        // Table header
        page.drawText('Date', { x: left, y, size: 11, font: fontBold })
        page.drawText('Account', { x: left + 100, y, size: 11, font: fontBold })
        page.drawText('Package', { x: left + 250, y, size: 11, font: fontBold })
        page.drawText('Amount', { x: left + 350, y, size: 11, font: fontBold })
        page.drawText('Description', { x: left + 430, y, size: 11, font: fontBold })
        y -= 20

        // Draw table data
        for (const r of rows || []) {
            if (y < pageMargin) {
                // Create new page
                page = pdfDoc.addPage([595.28, 841.89])
                y = 800

                // Redraw header on new page
                page.drawText('Date', { x: left, y, size: 11, font: fontBold })
                page.drawText('Account', { x: left + 100, y, size: 11, font: fontBold })
                page.drawText('Package', { x: left + 250, y, size: 11, font: fontBold })
                page.drawText('Amount', { x: left + 350, y, size: 11, font: fontBold })
                page.drawText('Description', { x: left + 430, y, size: 11, font: fontBold })
                y -= 20
            }

            // Draw row data with cleaned text
            page.drawText(cleanText(r.date) || '', { x: left, y, size: 9, font })

            const accountName = cleanText(r.account_name).slice(0, 18)
            page.drawText(accountName, { x: left + 100, y, size: 9, font })

            const packageName = cleanText(r.package_name || '-').slice(0, 12)
            page.drawText(packageName, { x: left + 250, y, size: 9, font })

            const amountColor = Number(r.amount) < 0 ? rgb(0.8, 0.2, 0.2) : rgb(0.2, 0.6, 0.2)
            page.drawText(`LL ${Number(r.amount || 0).toFixed(2)}`, {
                x: left + 350,
                y,
                size: 9,
                font,
                color: amountColor
            })

            const description = cleanText(r.description).slice(0, 25)
            page.drawText(description, { x: left + 430, y, size: 9, font })

            y -= lineHeight
        }

        // Save PDF
        const bytes = await pdfDoc.save()
        await writeFile(filePath, bytes)

        console.log('PDF exported successfully to:', filePath)
        return { canceled: false, filePath, success: true }

    } catch (error) {
        console.error('Error exporting PDF:', error)
        return { canceled: false, error: error.message, success: false }
    }
})

// ============ IPC: Window Controls ============
ipcMain.handle('window:minimize', () => {
    if (mainWindow) {
        mainWindow.minimize()
    }
})

ipcMain.handle('window:maximize', () => {
    if (mainWindow) {
        if (mainWindow.isMaximized()) {
            mainWindow.unmaximize()
        } else {
            mainWindow.maximize()
        }
    }
})

ipcMain.handle('window:close', () => {
    if (mainWindow) {
        mainWindow.close()
    }
})

ipcMain.handle('window:isMaximized', () => {
    return mainWindow ? mainWindow.isMaximized() : false
})

// ============ IPC: Login State Management ============
ipcMain.handle('auth:getLoginState', async () => {
    try {
        const fs = await import('node:fs/promises')
        const path = await import('node:path')

        const userData = app.getPath('userData')
        const loginFilePath = path.join(userData, 'login-state.json')

        try {
            const data = await fs.readFile(loginFilePath, 'utf8')
            const loginState = JSON.parse(data)
            return loginState.isLoggedIn || false
        } catch (error) {
            // File doesn't exist or is corrupted, assume not logged in
            return false
        }
    } catch (error) {
        console.error('Error reading login state:', error)
        return false
    }
})

ipcMain.handle('auth:saveLoginState', async (_evt, isLoggedIn) => {
    try {
        const fs = await import('node:fs/promises')
        const path = await import('node:path')

        const userData = app.getPath('userData')
        const loginFilePath = path.join(userData, 'login-state.json')

        const loginData = {
            isLoggedIn: Boolean(isLoggedIn),
            timestamp: new Date().toISOString()
        }

        await fs.writeFile(loginFilePath, JSON.stringify(loginData, null, 2), 'utf8')
        return { success: true }
    } catch (error) {
        console.error('Error saving login state:', error)
        return { success: false, error: error.message }
    }
})

ipcMain.handle('auth:clearLoginState', async () => {
    try {
        const fs = await import('node:fs/promises')
        const path = await import('node:path')

        const userData = app.getPath('userData')
        const loginFilePath = path.join(userData, 'login-state.json')

        try {
            await fs.unlink(loginFilePath)
        } catch (error) {
            // File doesn't exist, that's fine
        }

        return { success: true }
    } catch (error) {
        console.error('Error clearing login state:', error)
        return { success: false, error: error.message }
    }
})