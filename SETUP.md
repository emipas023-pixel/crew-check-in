# Crew Check-In System - Setup Guide

## 📁 Files Created

```
crew-checkin/
├── crew.html          # Mobile page for crews (checkboxes + comments)
├── dispatcher.html    # Dashboard for dispatchers (view + acknowledge)
├── styles.css         # Shared styling (mobile-optimized)
├── crew.js            # Crew page logic
├── dispatcher.js      # Dispatcher dashboard logic
└── SETUP.md           # This file
```

---

## 🚀 Quick Start (Demo Mode)

The system works **immediately** in demo mode using browser localStorage:

1. Open `crew.html` on a mobile device (or browser)
2. Fill out the form and submit
3. Open `dispatcher.html` in another browser/tab
4. See the submission appear!

**Limitation:** Demo mode only works on the same device/browser. For real multi-device use, set up Google Sheets below.

---

## 📊 Google Sheets Integration (FREE - Recommended)

### Step 1: Create Google Sheet

1. Go to [sheets.google.com](https://sheets.google.com)
2. Create new spreadsheet: **"Crew Check-Ins"**
3. Rename Sheet1 to **"Submissions"**
4. Add these headers in row 1:
   ```
   A1: Timestamp
   B1: Crew ID
   C1: Site Name
   D1: Changes
   E1: Comments
   F1: Status
   G1: Acknowledged At
   ```

### Step 2: Add Apps Script

1. In your Google Sheet: **Extensions → Apps Script**
2. Delete any existing code
3. Paste this code:

```javascript
const SHEET_NAME = 'Submissions';

function doPost(e) {
  const lock = LockService.getScriptLock();
  lock.tryLock(10000);
  
  try {
    const sheet = SpreadsheetApp.getActiveSpreadsheet().getSheetByName(SHEET_NAME);
    const data = JSON.parse(e.postData.contents);
    
    const rowData = [
      new Date(),
      data.crewId,
      data.siteName,
      data.changes.join(', '),
      data.comments,
      'pending',
      ''
    ];
    
    sheet.appendRow(rowData);
    
    return ContentService
      .createTextOutput(JSON.stringify({ success: true, id: new Date().getTime() }))
      .setMimeType(ContentService.MimeType.JSON);
      
  } finally {
    lock.releaseLock();
  }
}

function doGet(e) {
  const sheet = SpreadsheetApp.getActiveSpreadsheet().getSheetByName(SHEET_NAME);
  const data = sheet.getDataRange().getValues();
  const headers = data[0];
  
  const submissions = data.slice(1).map((row, index) => ({
    id: (index + 1).toString(),
    timestamp: row[0] instanceof Date ? row[0].toISOString() : row[0],
    crewId: row[1],
    siteName: row[2],
    changes: row[3] ? row[3].split(', ').filter(c => c) : [],
    comments: row[4],
    status: row[5] || 'pending',
    acknowledgedAt: row[6]
  })).reverse(); // Newest first
  
  return ContentService
    .createTextOutput(JSON.stringify({ submissions: submissions }))
    .setMimeType(ContentService.MimeType.JSON);
}

function doPut(e) {
  const lock = LockService.getScriptLock();
  lock.tryLock(10000);
  
  try {
    const sheet = SpreadsheetApp.getActiveSpreadsheet().getSheetByName(SHEET_NAME);
    const data = JSON.parse(e.postData.contents);
    const row = parseInt(data.id) + 1; // +1 for header row, +1 for 1-indexed
    
    // Update status to acknowledged
    sheet.getRange(row, 6).setValue('acknowledged');
    sheet.getRange(row, 7).setValue(new Date());
    
    return ContentService
      .createTextOutput(JSON.stringify({ success: true }))
      .setMimeType(ContentService.MimeType.JSON);
      
  } finally {
    lock.releaseLock();
  }
}
```

### Step 3: Deploy as Web App

1. Click **Deploy → New deployment**
2. Click gear icon → Select **Web app**
3. Settings:
   - **Description:** Crew Check-In API
   - **Execute as:** Me (your email)
   - **Who has access:** **Anyone** (important!)
4. Click **Deploy**
5. Copy the **Web app URL** (looks like `https://script.google.com/macros/s/.../exec`)

### Step 4: Update Configuration

**In `crew.js`:**
```javascript
const GOOGLE_SCRIPT_URL = 'PASTE_YOUR_WEB_APP_URL_HERE';
```

**In `dispatcher.js`:**
```javascript
const GOOGLE_SCRIPT_URL = 'PASTE_YOUR_WEB_APP_URL_HERE';
const USE_DEMO_MODE = false; // Change to false!
```

---

## 📱 Usage

### For Crews (Mobile)

1. Open `crew.html` on phone
2. Enter Crew ID and Site Name
3. Check applicable boxes:
   - ☑ Changed Reg
   - ☑ Relit
   - ☑ Changed Bend
   - ☑ Own Relight
4. Add comments if needed
5. Tap **Submit Report**

### For Dispatchers (Desktop/Tablet)

1. Open `dispatcher.html`
2. View all submissions in real-time
3. See stats: Pending, Today's count, Unique crews
4. Filter by status or search by crew ID
5. Click **✓ Acknowledge** when handled

---

## 🌐 Hosting Options

### Option 1: GitHub Pages (FREE)
```bash
# Push to GitHub repo, enable Pages in settings
# Access at: https://yourusername.github.io/repo/crew-checkin/crew.html
```

### Option 2: Netlify (FREE)
1. Drag & drop `crew-checkin` folder to [netlify.com](https://netlify.com)
2. Get instant URL: `https://random-name.netlify.app`

### Option 3: Local Network
```bash
# On your machine:
cd crew-checkin
python3 -m http.server 8000
# Access at: http://YOUR_IP:8000/crew.html
```

### Option 4: VPS / Existing Web Server
Upload files to your web server's public directory.

---

## 🔧 Customization

### Change Colors
Edit `styles.css` - search for `#667eea` and `#764ba2` (purple gradient)

### Add More Checkboxes
In `crew.html`, add:
```html
<label class="checkbox-label">
    <input type="checkbox" name="changes" value="your_new_option">
    <span class="checkmark"></span>
    Your Label Here
</label>
```

Update `dispatcher.js` changeLabels object to match.

---

## 📝 Notes

- **Offline support:** Crew page caches Crew ID in localStorage
- **Mobile-first:** Optimized for phone screens
- **No login required:** Keep it simple for crews
- **Acknowledged items:** Fade out but remain visible for history

---

## 🆘 Troubleshooting

**Submissions not appearing?**
- Check browser console for errors (F12)
- Verify Google Script URL is correct
- Ensure script is deployed as "Anyone" access

**CORS errors?**
- Google Apps Script requires `mode: 'no-cors'` (already set in crew.js)
- This is normal - the request still works

**Need help?**
Check the browser console and Google Apps Script execution logs.
