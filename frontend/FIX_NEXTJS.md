# 🔧 Fix Next.js Chunk Loading Error

## Quick Fix Commands

### Option 1: Use the Fix Script (Easiest)
**Double-click:** `FIX_FRONTEND.bat` (in root directory)

### Option 2: Manual Fix

```bash
# 1. Stop frontend server (Ctrl+C)

# 2. Navigate to frontend
cd d:\Faff\frontend

# 3. Delete .next folder
rmdir /s /q .next

# 4. Delete node_modules cache (if exists)
rmdir /s /q node_modules\.cache

# 5. Restart frontend
npm run dev
```

### Option 3: Complete Clean Rebuild

```bash
cd d:\Faff\frontend

# Delete everything
rmdir /s /q .next
rmdir /s /q node_modules
del package-lock.json

# Reinstall
npm install

# Restart
npm run dev
```

---

## 🔍 Common Causes

1. **Corrupted .next cache** - Most common
2. **Port conflict** - Another process using 3001
3. **Build cache issues** - Stale build files
4. **Browser cache** - Old chunks cached

---

## ✅ Step-by-Step Fix

### Step 1: Kill Frontend Process
```bash
# Kill Node on port 3001
netstat -ano | findstr :3001
taskkill /PID <PID> /F
```

### Step 2: Clear Next.js Cache
```bash
cd d:\Faff\frontend
rmdir /s /q .next
```

### Step 3: Clear Browser Cache
- Press `Ctrl + Shift + Delete`
- Clear cached images and files
- OR use Incognito/Private window

### Step 4: Restart Frontend
```bash
npm run dev
```

### Step 5: Hard Refresh Browser
- Press `Ctrl + F5` (hard refresh)
- OR close all tabs and reopen

---

## 🎯 If Still Not Working

### Try Port 3002:
```bash
# Edit frontend/.env.local
PORT=3002

# Restart
npm run dev
```

### Check for Port Conflicts:
```bash
netstat -ano | findstr ":3001 :3002"
```

### Full Reset:
```bash
# In frontend directory
rmdir /s /q .next
rmdir /s /q node_modules
del package-lock.json
npm install
npm run dev
```

---

## 💡 Prevention Tips

1. Always stop server with `Ctrl+C` (don't close window)
2. Clear `.next` folder if you see build errors
3. Use hard refresh (`Ctrl+F5`) after changes
4. Keep Next.js updated: `npm update next`

