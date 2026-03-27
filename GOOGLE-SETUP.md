# Google Sheets Backend - Quick Setup

## ⏱️ 10-Minute Setup

### Step 1: Create the Sheet (2 min)

1. Go to **[sheets.google.com](https://sheets.google.com)**
2. Click **+ Blank** (new spreadsheet)
3. Name it: `Crew Check-Ins`
4. Rename `Sheet1` to `Submissions` (double-click tab name)
5. Add headers in row 1:

| A | B | C | D | E | F | G |
|---|---|---|---|---|---|---|
| Timestamp | Crew ID | Site Name | Changes | Comments | Status | Acknowledged At |

---

### Step 2: Add the Script (3 min)

1. In your Google Sheet: **Extensions → Apps Script**
2. Delete all code in the editor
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
  const action = e.parameter.action;
  
  if (action === 'acknowledge') {
    return handleAcknowledge(e.parameter.id);
  }
  
  return getAllSubmissions();
}

function getAllSubmissions() {
  const sheet = SpreadsheetApp.getActiveSpreadsheet().getSheetByName(SHEET_NAME);
  const data = sheet.getDataRange().getValues();
  
  if (data.length <= 1) {
    return ContentService
      .createTextOutput(JSON.stringify({ submissions: [] }))
      .setMimeType(ContentService.MimeType.JSON);
  }
  
  const submissions = data.slice(1).map((row, index) => ({
    id: (index + 1).toString(),
    row: index + 2, // 1-indexed + header
    timestamp: row[0] instanceof Date ? row[0].toISOString() : row[0],
    crewId: row[1],
    siteName: row[2],
    changes: row[3] ? row[3].split(', ').filter(c => c) : [],
    comments: row[4],
    status: row[5] || 'pending',
    acknowledgedAt: row[6]
  })).reverse();
  
  return ContentService
    .createTextOutput(JSON.stringify({ submissions: submissions }))
    .setMimeType(ContentService.MimeType.JSON);
}

function handleAcknowledge(id) {
  const sheet = SpreadsheetApp.getActiveSpreadsheet().getSheetByName(SHEET_NAME);
  const row = parseInt(id) + 1; // Convert to sheet row number
  
  sheet.getRange(row, 6).setValue('acknowledged');
  sheet.getRange(row, 7).setValue(new Date());
  
  return ContentService
    .createTextOutput(JSON.stringify({ success: true }))
    .setMimeType(ContentService.MimeType.JSON);
}
```

4. Click **💾 Save** (or Ctrl+S)
5. Name the project: `Crew Check-In API`

---

### Step 3: Deploy as Web App (3 min)

1. Click blue **Deploy** button → **New deployment**
2. Click gear icon ⚙️ → Select **Web app**
3. Fill in:
   - **Description:** `Crew Check-In v1`
   - **Execute as:** `Me (your-email@gmail.com)`
   - **Who has access:** `Anyone` ⚠️ **(must be "Anyone")**
4. Click **Deploy**
5. Grant permissions when prompted:
   - Click **Review permissions**
   - Select your Google account
   - Click **Advanced → Go to (project name) (unsafe)** ← This is safe, it's your own script
   - Click **Allow**
6. Copy the **Web app URL** (starts with `https://script.google.com/macros/s/.../exec`)

---

### Step 4: Update the Code (2 min)

Open these files and replace the URL:

**`crew.js`** - Line 2:
```javascript
const GOOGLE_SCRIPT_URL = 'PASTE_YOUR_URL_HERE';
```

**`dispatcher.js`** - Line 2-3:
```javascript
const GOOGLE_SCRIPT_URL = 'PASTE_YOUR_URL_HERE';
const USE_DEMO_MODE = false;
```

---

## ✅ Test It Works

1. **Open `crew.html`** (can be local file or hosted)
2. Fill out the form with test data
3. Click **Submit Report**
4. Check your Google Sheet — new row should appear!
5. **Open `dispatcher.html`**
6. Click **🔄 Refresh**
7. Your submission should appear with an **Acknowledge** button

---

## 🔧 Troubleshooting

### "Permission denied" or 401 error
- Redeploy and ensure **Who has access: Anyone**
- Make sure you clicked **Allow** on the permissions screen

### Submissions not appearing in sheet
- Check **Extensions → Apps Script → Executions** tab for errors
- Verify the sheet name is exactly `Submissions`

### CORS errors in browser console
- This is normal with `no-cors` mode — the request still works
- Check your Google Sheet to confirm data arrived

### Need to update the script later
- Edit code in Apps Script editor
- Click **Manage deployments** → **Edit** (pencil icon) → **Deploy**
- No need to change the URL!

---

## 📱 Hosting the Pages (Optional)

For crews to access from their phones, host the pages:

### Easiest: GitHub Pages
1. Create GitHub repo
2. Upload `crew-checkin` folder
3. Settings → Pages → Enable
4. Share URL: `https://yourusername.github.io/repo/crew-checkin/crew.html`

### Or: Netlify Drop
1. Go to [app.netlify.com/drop](https://app.netlify.com/drop)
2. Drag the `crew-checkin` folder
3. Get instant URL like `https://random-name.netlify.app`

### Or: Your existing web server
Upload files to any web server — they're static HTML, works anywhere.

---

## 🎯 You're Done!

Crews can now submit from their phones → Google Sheets → Dispatchers see it on the dashboard.

Need help? Share any error messages and I'll help troubleshoot!
