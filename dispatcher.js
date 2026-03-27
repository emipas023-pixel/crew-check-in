// Configuration - Replace with your Google Sheets ID or use localStorage for demo
const GOOGLE_SCRIPT_URL = 'https://script.google.com/macros/s/AKfycbzcEID4zgYNd3wnA3Olipck-v3tygrk90-u2adEmpc4DRss2JodrvFipjueCOHe11janw/exec';
const USE_DEMO_MODE = false; // Set to false when using Google Sheets

document.addEventListener('DOMContentLoaded', () => {
    loadSubmissions();
    setupFilters();
});

function setupFilters() {
    document.getElementById('filterStatus').addEventListener('change', loadSubmissions);
    document.getElementById('searchCrew').addEventListener('input', loadSubmissions);
}

async function loadSubmissions() {
    const listEl = document.getElementById('submissionsList');
    const emptyEl = document.getElementById('emptyState');
    
    listEl.innerHTML = '<div class="loading">Loading submissions...</div>';
    emptyEl.classList.add('hidden');
    
    try {
        let submissions;
        
        if (USE_DEMO_MODE || GOOGLE_SCRIPT_URL === 'YOUR_GOOGLE_APPS_SCRIPT_URL_HERE') {
            // Demo mode - load from localStorage
            submissions = JSON.parse(localStorage.getItem('crewCheckins') || '[]');
        } else {
            // Live mode - fetch from Google Sheets
            submissions = await fetchFromGoogleSheets();
        }
        
        // Apply filters
        const statusFilter = document.getElementById('filterStatus').value;
        const searchTerm = document.getElementById('searchCrew').value.toLowerCase();
        
        let filtered = submissions;
        
        if (statusFilter === 'pending') {
            filtered = filtered.filter(s => s.status !== 'acknowledged');
        } else if (statusFilter === 'acknowledged') {
            filtered = filtered.filter(s => s.status === 'acknowledged');
        }
        
        if (searchTerm) {
            filtered = filtered.filter(s => 
                s.crewId.toLowerCase().includes(searchTerm) ||
                s.siteName.toLowerCase().includes(searchTerm)
            );
        }
        
        // Update stats
        updateStats(submissions);
        
        // Render
        if (filtered.length === 0) {
            listEl.innerHTML = '';
            emptyEl.classList.remove('hidden');
        } else {
            listEl.innerHTML = '';
            filtered.forEach(sub => {
                const card = createSubmissionCard(sub);
                listEl.appendChild(card);
            });
        }
        
    } catch (error) {
        console.error('Load error:', error);
        listEl.innerHTML = `<div class="message error">❌ Failed to load: ${error.message}</div>`;
    }
}

function updateStats(submissions) {
    const pending = submissions.filter(s => s.status !== 'acknowledged').length;
    const today = new Date().toISOString().split('T')[0];
    const todayCount = submissions.filter(s => s.timestamp.startsWith(today)).length;
    const uniqueCrews = new Set(submissions.map(s => s.crewId)).size;
    
    document.getElementById('pendingCount').textContent = pending;
    document.getElementById('todayCount').textContent = todayCount;
    document.getElementById('totalCrews').textContent = uniqueCrews;
}

function createSubmissionCard(sub) {
    const template = document.getElementById('submissionTemplate');
    const clone = template.content.cloneNode(true);
    const card = clone.querySelector('.submission-card');
    
    card.dataset.id = sub.id;
    if (sub.status === 'acknowledged') {
        card.classList.add('acknowledged');
    }
    
    // Header
    card.querySelector('.crew-id').textContent = `🚛 ${sub.crewId}`;
    card.querySelector('.site-name').textContent = sub.siteName;
    card.querySelector('.timestamp').textContent = formatTimestamp(sub.timestamp);
    
    // Changes
    const changesGrid = card.querySelector('.changes-grid');
    const changeLabels = {
        'changed_reg': 'Changed Reg',
        'relit': 'Relit',
        'changed_bend': 'Changed Bend',
        'own_relight': 'Own Relight'
    };
    
    const allChanges = Object.keys(changeLabels);
    changesGrid.innerHTML = allChanges.map(change => `
        <div class="change-item ${sub.changes.includes(change) ? 'active' : ''}">
            ${sub.changes.includes(change) ? '<span class="check">✓</span>' : '<span>○</span>'}
            <span>${changeLabels[change]}</span>
        </div>
    `).join('');
    
    // Comments
    const commentsSection = card.querySelector('.comments-section');
    if (sub.comments) {
        commentsSection.classList.remove('hidden');
        commentsSection.querySelector('.comments-text').textContent = sub.comments;
    }
    
    // Acknowledge button
    const ackBtn = card.querySelector('.acknowledge-btn');
    const ackBadge = card.querySelector('.acknowledged-badge');
    
    if (sub.status === 'acknowledged') {
        ackBtn.classList.add('hidden');
        ackBadge.classList.remove('hidden');
    }
    
    return card;
}

async function acknowledgeSubmission(btn) {
    const card = btn.closest('.submission-card');
    const submissionId = card.dataset.id;
    
    if (!confirm('Acknowledge this report?')) return;
    
    // Disable button during update
    btn.disabled = true;
    btn.textContent = 'Updating...';
    
    try {
        if (USE_DEMO_MODE || GOOGLE_SCRIPT_URL === 'YOUR_GOOGLE_APPS_SCRIPT_URL_HERE') {
            // Demo mode - update localStorage
            let submissions = JSON.parse(localStorage.getItem('crewCheckins') || '[]');
            const sub = submissions.find(s => s.id === submissionId);
            if (sub) {
                sub.status = 'acknowledged';
                sub.acknowledgedAt = new Date().toISOString();
                localStorage.setItem('crewCheckins', JSON.stringify(submissions));
            }
        } else {
            // Live mode - call Google Apps Script (use GET, no-cors)
            await fetch(`${GOOGLE_SCRIPT_URL}?action=acknowledge&id=${submissionId}`, {
                method: 'GET',
                mode: 'no-cors'
            });
        }
        
        // Update UI
        card.classList.add('acknowledged');
        btn.classList.add('hidden');
        card.querySelector('.acknowledged-badge').classList.remove('hidden');
        
        // Refresh stats and list
        await loadSubmissions();
        
    } catch (error) {
        console.error('Acknowledge error:', error);
        alert('Failed to acknowledge. Please try again.');
        btn.disabled = false;
        btn.textContent = '✓ Acknowledge';
    }
}

async function fetchFromGoogleSheets() {
    // This would fetch from your Google Apps Script endpoint
    // For now, return demo data
    const response = await fetch(GOOGLE_SCRIPT_URL + '?action=getAll');
    const data = await response.json();
    return data.submissions || [];
}

function formatTimestamp(isoString) {
    const date = new Date(isoString);
    const now = new Date();
    const isToday = date.toDateString() === now.toDateString();
    
    const timeStr = date.toLocaleTimeString('en-AU', { 
        hour: '2-digit', 
        minute: '2-digit' 
    });
    
    if (isToday) {
        return `Today, ${timeStr}`;
    }
    
    return date.toLocaleDateString('en-AU', { 
        day: 'numeric', 
        month: 'short',
        hour: '2-digit', 
        minute: '2-digit' 
    });
}
