// Configuration - Replace with your Google Apps Script URL
const GOOGLE_SCRIPT_URL = 'https://script.google.com/macros/s/AKfycbzcEID4zgYNd3wnA3Olipck-v3tygrk90-u2adEmpc4DRss2JodrvFipjueCOHe11janw/exec';

document.addEventListener('DOMContentLoaded', () => {
    // Auto-fill crew ID from localStorage if available
    const savedCrewId = localStorage.getItem('lastCrewId');
    if (savedCrewId) {
        document.getElementById('crewId').value = savedCrewId;
    }
});

document.getElementById('checkinForm').addEventListener('submit', async (e) => {
    e.preventDefault();
    
    const submitBtn = document.getElementById('submitBtn');
    const successMsg = document.getElementById('successMessage');
    const errorMsg = document.getElementById('errorMessage');
    
    // Reset messages
    successMsg.classList.add('hidden');
    errorMsg.classList.add('hidden');
    
    // Disable button
    submitBtn.disabled = true;
    submitBtn.textContent = 'Submitting...';
    
    // Gather form data
    const formData = {
        crewId: document.getElementById('crewId').value.trim(),
        siteName: document.getElementById('siteName').value.trim(),
        changes: Array.from(document.querySelectorAll('input[name="changes"]:checked'))
            .map(cb => cb.value),
        comments: document.getElementById('comments').value.trim(),
        timestamp: new Date().toISOString()
    };
    
    // Validate at least one change is selected
    if (formData.changes.length === 0 && !formData.comments) {
        errorMsg.textContent = '❌ Please select at least one change or add comments';
        errorMsg.classList.remove('hidden');
        submitBtn.disabled = false;
        submitBtn.textContent = 'Submit Report';
        return;
    }
    
    try {
        // Save crew ID for next time
        localStorage.setItem('lastCrewId', formData.crewId);
        
        // Submit to backend
        await submitToBackend(formData);
        
        // Show success
        successMsg.classList.remove('hidden');
        
        // Reset form (keep crew ID)
        document.getElementById('siteName').value = '';
        document.querySelectorAll('input[name="changes"]').forEach(cb => cb.checked = false);
        document.getElementById('comments').value = '';
        
        // Re-enable button
        submitBtn.disabled = false;
        submitBtn.textContent = 'Submit Report';
        
    } catch (error) {
        console.error('Submission error:', error);
        errorMsg.textContent = `❌ Error: ${error.message || 'Submission failed'}`;
        errorMsg.classList.remove('hidden');
        submitBtn.disabled = false;
        submitBtn.textContent = 'Submit Report';
    }
});

async function submitToBackend(data) {
    // Check if Google Script URL is configured
    if (GOOGLE_SCRIPT_URL === 'YOUR_GOOGLE_APPS_SCRIPT_URL_HERE') {
        // Demo mode - save to localStorage
        console.log('Demo mode - saving to localStorage');
        const existing = JSON.parse(localStorage.getItem('crewCheckins') || '[]');
        existing.unshift({
            ...data,
            id: Date.now().toString(),
            status: 'pending'
        });
        localStorage.setItem('crewCheckins', JSON.stringify(existing));
        await new Promise(resolve => setTimeout(resolve, 800));
        return { success: true };
    }
    
    // Live mode - send to Google Sheets
    const response = await fetch(GOOGLE_SCRIPT_URL, {
        method: 'POST',
        mode: 'no-cors', // Required for Google Apps Script
        headers: {
            'Content-Type': 'application/json'
        },
        body: JSON.stringify(data)
    });
    
    // With no-cors, we can't read the response, but if it doesn't throw, it worked
    return { success: true };
}
