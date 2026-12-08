import { db, auth, storage } from "../js/firebase-config.js";
import { onAuthStateChanged, signOut } from "https://www.gstatic.com/firebasejs/10.8.0/firebase-auth.js";
import { 
    collection, getDocs, addDoc, updateDoc, deleteDoc, doc, query, orderBy, serverTimestamp,
    writeBatch, Timestamp
} from "https://www.gstatic.com/firebasejs/10.8.0/firebase-firestore.js";
import { defaultJobs } from "../js/default-jobs.js";

import { ref, getDownloadURL } from "https://www.gstatic.com/firebasejs/10.8.0/firebase-storage.js";

// Applicant details come from a public form, so always escape them before showing.
function esc(value) {
    return String(value === undefined || value === null ? '' : value)
        .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
        .replace(/"/g, '&quot;').replace(/'/g, '&#39;');
}

function loadErrorText(error, what) {
    return error && error.code === 'permission-denied'
        ? `You do not have permission to see ${what}. Ask the owner to turn on Careers for you in Team &amp; Access.`
        : `Could not load ${what}. Please check your connection and reload.`;
}

// DOM Elements
const dashTabs = document.querySelectorAll('.dash-tab');
const panels = {
    'jobs-panel': document.getElementById('jobs-panel'),
    'applicants-panel': document.getElementById('applicants-panel')
};

// Modals
const jobModal = document.getElementById('jobModal');
const closeModals = document.querySelectorAll('.close-modal, .close-modal-btn');
const jobForm = document.getElementById('jobForm');
const openCreateJobModalBtn = document.getElementById('openCreateJobModal');
const loadStandardJobsBtn = document.getElementById('loadStandardJobsBtn');

// Data State
let currentJobs = [];
let currentApplicants = [];

// ==========================================
// Access comes from the central login at /Login/
// ==========================================
async function initAdminAuth() {
    // auth.js (loaded by the page) sends anyone not signed in to /Login/
    const user = await solisAuthReady;
    if (!user || sessionStorage.getItem('solis_auth_token') !== 'true') return;

    // Set user email in navbar badge if present
    const emailBadge = document.getElementById('userEmailBadge');
    if (emailBadge) {
        const email = sessionStorage.getItem('solis_user_email') || localStorage.getItem('solis_user_email') || 'admin@solisgreenindia.in';
        emailBadge.textContent = email;
    }

    // Careers now lives in the main project, so the same Google sign-in is used here.
    // Wait until this page's copy of Firebase has picked up that sign-in.
    const careersUser = await new Promise(resolve => {
        const stop = onAuthStateChanged(auth, u => { stop(); resolve(u); });
    });
    if (!careersUser || careersUser.email !== user.email) {
        const message = 'Your sign-in could not be confirmed. Please sign out and sign in again.';
        document.getElementById('jobsTableBody').innerHTML = `<tr><td colspan="5" class="text-center py-4 text-danger">${message}</td></tr>`;
        document.getElementById('applicantsTableBody').innerHTML = `<tr><td colspan="6" class="text-center py-4 text-danger">${message}</td></tr>`;
        return;
    }
    loadJobs();
    loadApplicants();
}

// Sign this page's copy of Firebase out too when leaving through the Sign Out button.
const pageLogout = window.handleLogout;
window.handleLogout = async () => {
    await signOut(auth).catch(() => {});
    if (typeof pageLogout === 'function') pageLogout();
};

// ==========================================
// Tab Navigation
// ==========================================
dashTabs.forEach(tab => {
    tab.addEventListener('click', () => {
        dashTabs.forEach(t => t.classList.remove('active'));
        tab.classList.add('active');
        Object.values(panels).forEach(p => p.style.display = 'none');
        const targetPanel = panels[tab.dataset.target];
        if (targetPanel) targetPanel.style.display = 'block';
    });
});

// ==========================================
// Modal Logic
// ==========================================
if (openCreateJobModalBtn) {
    openCreateJobModalBtn.addEventListener('click', () => {
        jobForm.reset();
        document.getElementById('jobId').value = '';
        document.getElementById('jobModalTitle').innerText = 'Create New Job Posting';
        jobModal.style.display = 'block';
    });
}

closeModals.forEach(btn => {
    btn.addEventListener('click', () => {
        jobModal.style.display = 'none';
    });
});

window.addEventListener('click', (e) => {
    if (e.target == jobModal) {
        jobModal.style.display = 'none';
    }
});

// ==========================================
// Jobs Management
// ==========================================
async function loadJobs() {
    const tbody = document.getElementById('jobsTableBody');
    try {
        const q = query(collection(db, "jobs"), orderBy("createdAt", "desc"));
        const snapshot = await getDocs(q);
        currentJobs = [];
        let html = '';
        
        if (snapshot.empty) {
            html = '<tr><td colspan="5" class="text-center py-4 text-muted"><i class="fa-solid fa-briefcase fs-3 mb-2 d-block opacity-50"></i>No job postings yet. The careers page is showing its standard openings.<br>Click "Load standard openings" to manage them here, or "Create New Job Posting" to add your own.</td></tr>';
        } else {
            snapshot.forEach(docSnap => {
                const data = docSnap.data();
                data.id = docSnap.id;
                currentJobs.push(data);
                
                const statusBadge = data.isActive 
                    ? `<span class="badge-custom active"><i class="fa-solid fa-circle text-success me-1" style="font-size:0.45rem;"></i> Active</span>` 
                    : `<span class="badge-custom inactive">Inactive</span>`;
                    
                html += `
                    <tr>
                        <td>
                            <strong>${esc(data.title)}</strong>
                            <br><small class="text-muted font-mono" style="font-size:0.75rem;">/careers/${esc(data.slug)}/</small>
                        </td>
                        <td>${esc(data.department || '-')}</td>
                        <td>${esc(data.location || 'Kerala')}</td>
                        <td>${statusBadge}</td>
                        <td class="text-center text-nowrap">
                            <button class="action-btn edit-job" data-id="${data.id}" title="Edit Job Posting"><i class="fas fa-edit text-primary"></i></button>
                            <button class="action-btn toggle-job" data-id="${data.id}" title="${data.isActive ? 'Disable' : 'Enable'}"><i class="fas ${data.isActive ? 'fa-eye-slash text-warning' : 'fa-eye text-success'}"></i></button>
                            <button class="action-btn delete delete-job" data-id="${data.id}" title="Delete"><i class="fas fa-trash-can text-danger"></i></button>
                        </td>
                    </tr>
                `;
            });
        }
        tbody.innerHTML = html;
        attachJobActionListeners();
        updateStandardJobsButton();
    } catch (error) {
        console.error("Error loading jobs:", error);
        tbody.innerHTML = `<tr><td colspan="5" class="text-center py-4 text-danger">${loadErrorText(error, 'job postings')}</td></tr>`;
    }
}

// ==========================================
// Standard openings: copy the careers page's built-in list into the database
// ==========================================
function missingStandardJobs() {
    const have = new Set(currentJobs.flatMap(j => [j.slug, j.id]));
    return defaultJobs.filter(j => !have.has(j.slug));
}

function updateStandardJobsButton() {
    if (!loadStandardJobsBtn) return;
    const missing = missingStandardJobs();
    loadStandardJobsBtn.style.display = missing.length ? '' : 'none';
    loadStandardJobsBtn.querySelector('span').textContent = missing.length === defaultJobs.length
        ? `Load ${missing.length} standard openings`
        : `Add ${missing.length} missing standard opening${missing.length === 1 ? '' : 's'}`;
}

if (loadStandardJobsBtn) {
    loadStandardJobsBtn.addEventListener('click', async () => {
        const missing = missingStandardJobs();
        if (!missing.length) return;
        const names = missing.map(j => '• ' + j.title).join('\n');
        if (!confirm(`Add these ${missing.length} openings as active job postings?\n\n${names}\n\nYou can edit, hide or delete each one afterwards.`)) return;

        const label = loadStandardJobsBtn.innerHTML;
        loadStandardJobsBtn.disabled = true;
        loadStandardJobsBtn.innerHTML = '<i class="fas fa-spinner fa-spin me-1"></i> Adding...';
        try {
            // Keep the careers page order: the first opening is the newest.
            const base = Date.now();
            const batch = writeBatch(db);
            missing.forEach(job => {
                const order = defaultJobs.findIndex(j => j.slug === job.slug);
                batch.set(doc(db, "jobs", job.slug), {
                    title: job.title,
                    slug: job.slug,
                    department: job.department || '',
                    location: job.location || '',
                    type: job.type || 'Full Time',
                    experience: job.experience || '',
                    qualification: '',
                    salary: job.salary || '',
                    description: '',
                    requirements: '',
                    responsibilities: '',
                    benefits: '',
                    isUrgent: job.isUrgent === true,
                    isActive: true,
                    createdAt: Timestamp.fromMillis(base - order * 1000),
                    updatedAt: serverTimestamp()
                });
            });
            await batch.commit();
            await loadJobs();
        } catch (error) {
            console.error("Error adding standard openings:", error);
            alert(error && error.code === 'permission-denied'
                ? 'You do not have permission to add job postings.'
                : 'Could not add the openings: ' + (error.message || error));
        } finally {
            loadStandardJobsBtn.disabled = false;
            if (loadStandardJobsBtn.innerHTML.includes('fa-spin')) loadStandardJobsBtn.innerHTML = label;
            updateStandardJobsButton();
        }
    });
}

jobForm.addEventListener('submit', async (e) => {
    e.preventDefault();
    const saveBtn = document.getElementById('saveJobBtn');
    saveBtn.innerHTML = '<span class="spinner-border spinner-border-sm me-1"></span> Saving...';
    saveBtn.disabled = true;

    const id = document.getElementById('jobId').value;
    const jobData = {
        title: document.getElementById('jobTitle').value.trim(),
        slug: document.getElementById('jobSlug').value.trim(),
        department: document.getElementById('jobDepartment').value.trim(),
        location: document.getElementById('jobLocation').value.trim(),
        type: document.getElementById('jobType').value,
        experience: document.getElementById('jobExperience').value.trim(),
        qualification: document.getElementById('jobQualification').value.trim(),
        salary: document.getElementById('jobSalary').value.trim(),
        description: document.getElementById('jobDescription').value.trim(),
        requirements: document.getElementById('jobRequirements').value.trim(),
        responsibilities: document.getElementById('jobResponsibilities').value.trim(),
        benefits: document.getElementById('jobBenefits').value.trim(),
        isActive: document.getElementById('jobIsActive').checked,
        updatedAt: serverTimestamp()
    };

    try {
        if (id) {
            // Update
            await updateDoc(doc(db, "jobs", id), jobData);
        } else {
            // Create
            jobData.createdAt = serverTimestamp();
            await addDoc(collection(db, "jobs"), jobData);
        }
        jobModal.style.display = 'none';
        loadJobs();
    } catch (error) {
        alert("Error saving job: " + error.message);
    } finally {
        saveBtn.innerHTML = '<i class="fa-solid fa-floppy-disk me-1"></i> Save Job Posting';
        saveBtn.disabled = false;
    }
});

function attachJobActionListeners() {
    document.querySelectorAll('.edit-job').forEach(btn => {
        btn.addEventListener('click', (e) => {
            const id = e.currentTarget.dataset.id;
            const job = currentJobs.find(j => j.id === id);
            if (job) {
                document.getElementById('jobId').value = job.id;
                document.getElementById('jobTitle').value = job.title || '';
                document.getElementById('jobSlug').value = job.slug || '';
                document.getElementById('jobDepartment').value = job.department || '';
                document.getElementById('jobLocation').value = job.location || '';
                document.getElementById('jobType').value = job.type || 'Full Time';
                document.getElementById('jobExperience').value = job.experience || '';
                document.getElementById('jobQualification').value = job.qualification || '';
                document.getElementById('jobSalary').value = job.salary || '';
                document.getElementById('jobDescription').value = job.description || '';
                document.getElementById('jobRequirements').value = job.requirements || '';
                document.getElementById('jobResponsibilities').value = job.responsibilities || '';
                document.getElementById('jobBenefits').value = job.benefits || '';
                document.getElementById('jobIsActive').checked = job.isActive !== false;
                
                document.getElementById('jobModalTitle').innerText = 'Edit Job Posting';
                jobModal.style.display = 'block';
            }
        });
    });

    document.querySelectorAll('.toggle-job').forEach(btn => {
        btn.addEventListener('click', async (e) => {
            const id = e.currentTarget.dataset.id;
            const job = currentJobs.find(j => j.id === id);
            if (job) {
                const action = job.isActive ? 'disable' : 'enable';
                if (confirm(`Are you sure you want to ${action} this job posting?`)) {
                    await updateDoc(doc(db, "jobs", id), { isActive: !job.isActive });
                    loadJobs();
                }
            }
        });
    });

    document.querySelectorAll('.delete-job').forEach(btn => {
        btn.addEventListener('click', async (e) => {
            const id = e.currentTarget.dataset.id;
            if (confirm('Are you sure you want to permanently delete this job posting? This cannot be undone.')) {
                await deleteDoc(doc(db, "jobs", id));
                loadJobs();
            }
        });
    });
}

// ==========================================
// Applicants Management
// ==========================================
async function loadApplicants() {
    const tbody = document.getElementById('applicantsTableBody');
    try {
        const q = query(collection(db, "applicants"), orderBy("createdAt", "desc"));
        const snapshot = await getDocs(q);
        currentApplicants = [];
        
        snapshot.forEach(docSnap => {
            const data = docSnap.data();
            data.id = docSnap.id;
            currentApplicants.push(data);
        });
        
        renderApplicantsTable();
    } catch (error) {
        console.error("Error loading applicants:", error);
        tbody.innerHTML = `<tr><td colspan="6" class="text-center py-4 text-danger">${loadErrorText(error, 'applications')}</td></tr>`;
    }
}

function isFirebaseFile(url) {
    return typeof url === 'string' && url.startsWith('https://firebasestorage.googleapis.com/');
}

function renderApplicantsTable() {
    const search = (document.getElementById('searchApplicant').value || '').toLowerCase();
    const filter = document.getElementById('filterStatus').value;
    
    let filtered = currentApplicants.filter(a => {
        const nameMatch = (a.fullName || '').toLowerCase().includes(search);
        const emailMatch = (a.email || '').toLowerCase().includes(search);
        const matchesFilter = filter ? a.status === filter : true;
        return (nameMatch || emailMatch) && matchesFilter;
    });

    let html = '';
    if (filtered.length === 0) {
        html = '<tr><td colspan="6" class="text-center py-4 text-muted"><i class="fa-solid fa-inbox fs-3 mb-2 d-block opacity-50"></i>No applicants match the criteria.</td></tr>';
    } else {
        filtered.forEach(a => {
            const dateStr = a.createdAt ? new Date(a.createdAt.toMillis ? a.createdAt.toMillis() : a.createdAt).toLocaleDateString('en-IN', { day:'2-digit', month:'short', year:'numeric' }) : 'N/A';
            const statusClass = 'status-' + (a.status ? esc(String(a.status).toLowerCase()) : 'applied');
            
            html += `
                <tr>
                    <td>
                        <strong class="text-dark">${esc(a.fullName || 'Candidate')}</strong><br>
                        <small class="text-muted">
                            <a href="mailto:${esc(a.email)}" class="text-decoration-none">${esc(a.email || '-')}</a> | 
                            <a href="tel:${esc(a.mobile)}" class="text-decoration-none text-muted">${esc(a.mobile || '-')}</a>
                        </small>
                    </td>
                    <td><span class="badge bg-light text-dark border">${esc(a.positionAppliedFor || 'General Application')}</span></td>
                    <td>${esc(a.experience || '-')}</td>
                    <td class="small text-muted">${dateStr}</td>
                    <td>
                        <select class="status-select ${statusClass}" data-id="${a.id}">
                            <option value="Applied" ${a.status === 'Applied' ? 'selected' : ''}>Applied</option>
                            <option value="Shortlisted" ${a.status === 'Shortlisted' ? 'selected' : ''}>Shortlisted</option>
                            <option value="Interview" ${a.status === 'Interview' ? 'selected' : ''}>Interview</option>
                            <option value="Selected" ${a.status === 'Selected' ? 'selected' : ''}>Selected</option>
                            <option value="Rejected" ${a.status === 'Rejected' ? 'selected' : ''}>Rejected</option>
                        </select>
                    </td>
                    <td>
                        ${a.resumePath || isFirebaseFile(a.resumeUrl) ? `<button type="button" data-id="${esc(a.id)}" class="view-resume btn btn-sm btn-outline-primary rounded-pill px-3 py-1" style="font-size:0.75rem;"><i class="fa-solid fa-file-pdf me-1"></i> View Resume</button>` : '<span class="text-muted small">No Resume</span>'}
                    </td>
                </tr>
            `;
        });
    }
    document.getElementById('applicantsTableBody').innerHTML = html;
    
    document.querySelectorAll('.view-resume').forEach(btn => {
        btn.addEventListener('click', async () => {
            const a = currentApplicants.find(x => x.id === btn.dataset.id);
            if (!a) return;
            const tab = window.open('', '_blank');
            if (tab) tab.opener = null;
            try {
                const url = a.resumePath ? await getDownloadURL(ref(storage, a.resumePath)) : a.resumeUrl;
                if (tab) tab.location.href = url; else window.location.href = url;
            } catch (err) {
                if (tab) tab.close();
                alert('Could not open the resume: ' + (err.code || err.message));
            }
        });
    });

    // Status update listeners
    document.querySelectorAll('.status-select').forEach(select => {
        select.addEventListener('change', async (e) => {
            const id = e.target.dataset.id;
            const newStatus = e.target.value;
            try {
                await updateDoc(doc(db, "applicants", id), { status: newStatus });
                const index = currentApplicants.findIndex(x => x.id === id);
                if (index !== -1) currentApplicants[index].status = newStatus;
                renderApplicantsTable();
            } catch (err) {
                alert("Error updating status: " + err.message);
            }
        });
    });
}

document.getElementById('searchApplicant').addEventListener('input', renderApplicantsTable);
document.getElementById('filterStatus').addEventListener('change', renderApplicantsTable);

// Initialize Auth & Dashboard
initAdminAuth();
