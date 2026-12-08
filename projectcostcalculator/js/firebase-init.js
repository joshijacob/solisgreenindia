// js/firebase-init.js

const firebaseConfig = {
  apiKey: "AIzaSyB8XGJKxo9jTJDB7UtMpQBuoCT_wqHdEfQ",
  authDomain: "studio-5037599641-c95bb.firebaseapp.com",
  projectId: "studio-5037599641-c95bb",
  storageBucket: "studio-5037599641-c95bb.firebasestorage.app",
  messagingSenderId: "926423630278",
  appId: "1:926423630278:web:863385eebd09961c49f2c7"
};

// Initialize Firebase
if (!firebase.apps.length) {
    firebase.initializeApp(firebaseConfig);
}
const dbFirestore = firebase.firestore();
const authFirebase = firebase.auth();

// ========================================================
// STAFF ACCESS (enforced on the server by firestore.rules)
// ========================================================
const SOLIS_SUPER_ADMIN = 'solisgreenenergysolutions@gmail.com';
const SOLIS_ALL_PERMISSIONS = {
    cost_calculator: true, quotes_proposals: true, leads_tracker: true, bom_master: true, analytics: true,
    seo_center: true, user_management: true, careers_admin: true, public_website: true
};

// Resolves once Firebase has restored any saved sign-in.
const solisAuthReady = new Promise(resolve => {
    const stop = authFirebase.onAuthStateChanged(user => { stop(); resolve(user); });
});

// Looks up what the signed-in user may do. Throws an error with a .code when access is refused.
async function loadStaffAccess(user) {
    const refuse = (code, message) => Object.assign(new Error(message), { code });
    const email = ((user && user.email) || '').toLowerCase();
    if (!email) throw refuse('not-authorised', 'Please sign in with your staff account.');
    if (!user.emailVerified) {
        throw refuse('email-not-verified', 'This Google account has no verified email address.');
    }
    const session = await user.getIdTokenResult();
    if (session.signInProvider !== 'google.com') {
        throw refuse('not-google', 'Please sign in with Google.');
    }
    if (email === SOLIS_SUPER_ADMIN) {
        return { email, role: 'super_admin', name: 'Solis Super Admin', permissions: { ...SOLIS_ALL_PERMISSIONS } };
    }
    const snap = await dbFirestore.collection('staff').doc(email).get();
    const staff = snap.exists ? snap.data() : null;
    if (!staff || staff.status !== 'active') {
        throw refuse('not-authorised', 'Access Denied: your account is not active in Solis User Management. Please contact the Super Admin.');
    }
    // The public website is open to everyone; User Management is for the super admin only.
    const permissions = { ...(staff.permissions || {}), public_website: true, user_management: false };
    return { email, role: staff.role === 'super_admin' ? 'admin' : (staff.role || 'sales'), name: staff.name || email, permissions };
}

// Note the time of a real sign-in, shown as "Last sign-in" in User Management.
function recordStaffSignIn(email) {
    return dbFirestore.collection('staff').doc(String(email).toLowerCase())
        .update({ lastLogin: firebase.firestore.FieldValue.serverTimestamp() })
        .catch(err => console.warn('Sign-in time not recorded:', err.code || err.message));
}

function storeStaffSession(access) {
    [sessionStorage, localStorage].forEach(store => {
        store.setItem('solis_auth_token', 'true');
        store.setItem('solis_user_email', access.email);
        store.setItem('solis_user_role', access.role);
        store.setItem('solis_user_name', access.name);
        store.setItem('solis_user_permissions', JSON.stringify(access.permissions));
        store.setItem('solis_admin_logged_in', String(access.role === 'admin' || access.role === 'super_admin'));
    });
}

// Remove password data that earlier versions left in this browser.
try {
    const cachedUsers = JSON.parse(localStorage.getItem('solis_users_db') || 'null');
    if (Array.isArray(cachedUsers)) {
        cachedUsers.forEach(u => { if (u) { delete u.password; delete u.passwordHash; } });
        localStorage.setItem('solis_users_db', JSON.stringify(cachedUsers));
    }
    localStorage.removeItem('solis_session_sig');
    sessionStorage.removeItem('solis_session_sig');
    document.cookie = 'solis_session_sig=; path=/; expires=Thu, 01 Jan 1970 00:00:00 GMT; SameSite=Lax';
} catch (e) {}

// Add the staff member's login token to direct Firestore REST calls from admin pages.
(function () {
    const base = 'https://firestore.googleapis.com/v1/projects/' + firebaseConfig.projectId + '/';
    const plainFetch = window.fetch.bind(window);
    window.fetch = async function (input, init) {
        if (typeof input !== 'string' || !input.startsWith(base)) return plainFetch(input, init);
        await solisAuthReady;
        const user = authFirebase.currentUser;
        if (!user) return plainFetch(input, init);
        const headers = new Headers((init && init.headers) || {});
        headers.set('Authorization', 'Bearer ' + await user.getIdToken());
        return plainFetch(input, { ...init, headers });
    };
})();

// Global Sync Function
async function syncFirebaseToLocal() {
    try {
        const masterRef = dbFirestore.collection('solis').doc('masterData');
        const bomRef = dbFirestore.collection('solis').doc('bomTemplates');
        const formConfigRef = dbFirestore.collection('solis').doc('formConfig');

        const [masterSnap, bomSnap, formConfigSnap] = await Promise.all([
            masterRef.get(),
            bomRef.get(),
            formConfigRef.get().catch(() => ({ exists: false }))
        ]);

        let updated = false;

        if (masterSnap.exists) {
            const fbMaster = masterSnap.data();
            const localMaster = localStorage.getItem('solis-master-data');
            
            // Schema validation: if firebase has old schema or is missing required collections or has fewer than 25 panels, force push full master
            if (
                fbMaster.panels !== undefined || 
                fbMaster.panelProducts === undefined ||
                fbMaster.inverterProducts === undefined ||
                !fbMaster.supply || 
                !fbMaster.profitMargins ||
                !Array.isArray(fbMaster.panelProducts) ||
                fbMaster.panelProducts.length < 25
            ) {
                const dataToPush = localMaster ? JSON.parse(localMaster) : (typeof DEFAULT_MASTER_DATA !== 'undefined' ? DEFAULT_MASTER_DATA : null);
                if (dataToPush) {
                    await masterRef.set(dataToPush).catch(e => console.warn("Master data not updated:", e.code));
                }
            } else {
                let needsUpdate = false;
                
                // Migrate legacy supply items that lack a category or have an invalid old category
                if (fbMaster.supply) {
                    const validCategories = (typeof DEFAULT_MASTER_DATA !== 'undefined' && DEFAULT_MASTER_DATA.SUPPLY_CATEGORIES) ? DEFAULT_MASTER_DATA.SUPPLY_CATEGORIES : [];
                    for (const item in fbMaster.supply) {
                        const currentCat = fbMaster.supply[item].category;
                        if (!currentCat || !validCategories.includes(currentCat)) {
                            // Find default category from db.js, or fallback to Uncategorized
                            const defaultCat = (typeof DEFAULT_MASTER_DATA !== 'undefined' && DEFAULT_MASTER_DATA.supply && DEFAULT_MASTER_DATA.supply[item]) 
                                ? DEFAULT_MASTER_DATA.supply[item].category 
                                : 'Uncategorized';
                            fbMaster.supply[item].category = defaultCat;
                            needsUpdate = true;
                        }
                    }
                }
                
                const fbMasterStr = JSON.stringify(fbMaster);
                if (localMaster !== fbMasterStr) {
                    localStorage.setItem('solis-master-data', fbMasterStr);
                    updated = true;
                }
                
                // If we performed a migration, push the fixed structure back up
                if (needsUpdate) {
                    await masterRef.set(fbMaster).catch(e => console.warn("Master data not updated:", e.code));
                }
            }
        }

        if (bomSnap.exists) {
            const fbBom = bomSnap.data();
            const localBom = localStorage.getItem('solis-bom-templates');
            
            // Schema validation for BOM
            // If fbBom is empty, missing On-Grid, force push local up
            if (Object.keys(fbBom).length === 0 || !fbBom['On-Grid']) {
                if (localBom) {
                    await bomRef.set(JSON.parse(localBom)).catch(e => console.warn("BOM not updated:", e.code));
                }
            } else {
                const fbBomStr = JSON.stringify(fbBom);
                if (localBom !== fbBomStr) {
                    localStorage.setItem('solis-bom-templates', fbBomStr);
                    updated = true;
                }
            }
        }

        // Form Config synchronization (Districts, Roof Types, Electrical Phases, Scopes, Custom Dropdowns)
        if (formConfigSnap && formConfigSnap.exists) {
            const fbConfig = formConfigSnap.data();
            const localConfig = localStorage.getItem('solis-form-config');
            if (fbConfig && Array.isArray(fbConfig.districts) && fbConfig.districts.length > 0) {
                const fbConfigStr = JSON.stringify(fbConfig);
                if (localConfig !== fbConfigStr) {
                    localStorage.setItem('solis-form-config', fbConfigStr);
                    updated = true;
                }
            }
        } else if (formConfigRef) {
            // First time push default form config to Firebase if missing
            const localConfig = localStorage.getItem('solis-form-config');
            const dataToPush = localConfig ? JSON.parse(localConfig) : (typeof DEFAULT_FORM_CONFIG !== 'undefined' ? DEFAULT_FORM_CONFIG : null);
            if (dataToPush) {
                await formConfigRef.set(dataToPush).catch(() => {});
                console.log("Initialized Form Config in Firebase");
            }
        }

        return updated;
    } catch (e) {
        console.error("Firebase Sync Error:", e);
        return false;
    }
}

// Global Save Hooks (to be called by db.js)
async function pushMasterToFirebase(data) {
    try {
        await dbFirestore.collection('solis').doc('masterData').set(data);
    } catch(e) { console.error("Error pushing master data:", e); }
}

async function pushBOMToFirebase(data) {
    try {
        await dbFirestore.collection('solis').doc('bomTemplates').set(data);
    } catch(e) { console.error("Error pushing BOM templates:", e); }
}

async function pushFormConfigToFirebase(data) {
    try {
        await dbFirestore.collection('solis').doc('formConfig').set(data);
        console.log("Form config synced to Cloud Firestore successfully");
    } catch(e) { console.error("Error pushing form config:", e); }
}
window.pushFormConfigToFirebase = pushFormConfigToFirebase;

async function saveQuoteToFirebase(quoteData, quoteId = null) {
    try {
        const revNum = typeof quoteData.revision === 'number' ? quoteData.revision : (parseInt(quoteData.revision) || 0);
        const revLabel = quoteData.revisionLabel || (revNum > 0 ? `Rev-${String(revNum).padStart(2, '0')}` : 'Rev-00');

        const loggedEmail = ((authFirebase.currentUser && authFirebase.currentUser.email) || '').toLowerCase();
        const loggedName = sessionStorage.getItem('solis_user_name') || localStorage.getItem('solis_user_name') || '';
        const execName = quoteData.parameters?.salesExecutive || quoteData.salesExecutive || loggedName || (typeof window.resolveSalesExecutiveName === 'function' ? window.resolveSalesExecutiveName(loggedEmail) : 'Sales Executive');

        const enrichedData = {
            ...quoteData,
            revision: revNum,
            revisionLabel: revLabel,
            updatedAt: firebase.firestore.FieldValue.serverTimestamp(),
            createdByEmail: loggedEmail,
            createdByName: execName,
            salesExecutive: execName,
            createdByRole: sessionStorage.getItem('solis_user_role') || localStorage.getItem('solis_user_role') || 'Unknown'
        };

        if (quoteId) {
            // Update existing in-place (Edit mode)
            await dbFirestore.collection('solis-quotes').doc(quoteId).update(enrichedData);
            console.log("Quote updated with ID:", quoteId);
            return quoteId;
        } else {
            // Create brand new quote or new revision (Rev-01, Rev-02)
            enrichedData.createdAt = firebase.firestore.FieldValue.serverTimestamp();
            const docRef = await dbFirestore.collection('solis-quotes').add(enrichedData);
            console.log("New quote/revision saved with ID:", docRef.id, "Revision:", revLabel);
            return docRef.id;
        }
    } catch (e) {
        console.error("Error saving quote to Firebase:", e);
        return null;
    }
}
