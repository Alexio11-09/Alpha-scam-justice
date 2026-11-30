// © 2026 ALPHA SCAM JUSTICE
// Secure Hidden Administrator Dashboard

"use strict";

// ==========================================
// 1. SUPABASE CONNECTION
// ==========================================

const supabaseClient = window.supabase.createClient(
    SUPABASE_URL,
    SUPABASE_ANON_KEY
);


// ==========================================
// 2. ELEMENTS
// ==========================================

const loginSection = document.getElementById("loginSection");
const dashboardSection = document.getElementById("dashboardSection");

const loginForm = document.getElementById("loginForm");
const loginMessage = document.getElementById("loginMessage");

const dashboardMessage = document.getElementById("dashboardMessage");
const complaintsList = document.getElementById("complaintsList");

const loginButton = loginForm.querySelector(
    'button[type="submit"]'
);

const logo = document.getElementById("secretAdminLogo");


// ==========================================
// 3. HIDE ADMIN INTERFACE INITIALLY
// ==========================================

function hideAdminInterface() {
    document.getElementById("adminView").hidden = true;
}

hideAdminInterface();


// ==========================================
// 4. PANEL CONTROL
// ==========================================

function openAdminPanel() {
    window.showPanel("admin");

    loginMessage.textContent = "";
}

function returnToPublic() {
    complaintsList.innerHTML = "";

    dashboardMessage.textContent = "";

    loginForm.reset();

    loginMessage.textContent = "";

    window.showPanel("public");
}


// ==========================================
// 5. LOGIN SCREEN
// ==========================================

function showLogin() {
    loginSection.hidden = false;

    dashboardSection.hidden = true;
}


// ==========================================
// 6. DASHBOARD SCREEN
// ==========================================

function showDashboard(user) {
    loginSection.hidden = true;

    dashboardSection.hidden = false;

    document.getElementById("adminWelcome").textContent =
        "Logged in as " + user.email;
}


// ==========================================
// 7. VERIFY ADMIN PERMISSIONS
// ==========================================

async function verifyAdmin() {
    const { data, error } = await supabaseClient.rpc(
        "is_complaint_admin"
    );

    if (error) {
        console.error("Admin verification error:", error);

        return false;
    }

    return data === true;
}


// ==========================================
// 8. CHECK EXISTING SESSION
// ==========================================

async function checkSession() {
    try {
        const { data, error } =
            await supabaseClient.auth.getUser();

        if (error || !data.user) {
            return false;
        }

        const authorised = await verifyAdmin();

        if (!authorised) {
            await supabaseClient.auth.signOut();

            return false;
        }

        // Restore admin panel after refresh.

        openAdminPanel();

        showDashboard(data.user);

        await loadComplaints();

        return true;

    } catch (error) {
        console.error("Session check failed:", error);

        return false;
    }
}


// ==========================================
// 9. HIDDEN FIVE-TAP LOGO ACCESS
// ==========================================

let logoTapCount = 0;

let logoTapTimer = null;

if (logo) {

    logo.addEventListener("click", async function(event) {

        event.preventDefault();

        logoTapCount++;

        clearTimeout(logoTapTimer);

        logoTapTimer = setTimeout(() => {
            logoTapCount = 0;
        }, 2000);

        if (logoTapCount >= 5) {

            logoTapCount = 0;

            clearTimeout(logoTapTimer);

            openAdminPanel();

            const authenticated = await checkSession();

            if (!authenticated) {
                showLogin();
            }
        }
    });
}


// ==========================================
// 10. ADMIN LOGIN
// ==========================================

loginForm.addEventListener("submit", async function(event) {

    event.preventDefault();

    loginButton.disabled = true;

    loginButton.textContent = "Signing in...";

    loginMessage.textContent = "";

    const email = document
        .getElementById("adminEmail")
        .value.trim();

    const password = document
        .getElementById("adminPassword")
        .value;

    try {

        const { data, error } =
            await supabaseClient.auth.signInWithPassword({
                email,
                password
            });

        if (error) {
            throw error;
        }

        const authorised = await verifyAdmin();

        if (!authorised) {

            await supabaseClient.auth.signOut();

            throw new Error(
                "Access denied. Administrator account required."
            );
        }

        loginForm.reset();

        showDashboard(data.user);

        await loadComplaints();

    } catch (error) {

        loginMessage.textContent = error.message;

    } finally {

        loginButton.disabled = false;

        loginButton.textContent = "Secure Login →";
    }
});


// ==========================================
// 11. LOAD COMPLAINTS
// ==========================================

async function loadComplaints() {

    complaintsList.innerHTML = "";

    dashboardMessage.textContent = "Loading complaints...";

    const authorised = await verifyAdmin();

    if (!authorised) {

        dashboardMessage.textContent =
            "Your administrator session is no longer valid.";

        return;
    }

    const { data, error } = await supabaseClient
        .from("complaints")
        .select("*")
        .order("created_at", { ascending: false });

    if (error) {

        dashboardMessage.textContent =
            "Could not load complaints: " + error.message;

        return;
    }

    dashboardMessage.textContent =
        data.length + " complaint(s) found.";

    if (data.length === 0) {

        const message = document.createElement("p");

        message.textContent =
            "No complaints have been submitted yet.";

        complaintsList.appendChild(message);

        return;
    }

    data.forEach(complaint => {

        const card = document.createElement("article");

        card.className = "complaint-form";

        // REPORT CODE

        const heading = document.createElement("h2");

        heading.textContent = complaint.report_code;

        card.appendChild(heading);

        // COMPLAINT DETAILS

        const details = document.createElement("div");

        details.className = "form-footer";

        const fields = [
            ["Reported number", complaint.reported_phone],
            ["Category", complaint.category],
            ["Incident date", complaint.incident_date || "Not provided"],
            ["Description", complaint.description],
            ["Reporter", complaint.reporter_name || "Not provided"],
            ["Email", complaint.contact_email || "Not provided"],
            ["Submitted", new Date(
                complaint.created_at
            ).toLocaleString()],
            ["Current status", complaint.status]
        ];

        fields.forEach(([label, value]) => {

            const row = document.createElement("p");

            const strong = document.createElement("strong");

            strong.textContent = label + ": ";

            row.appendChild(strong);

            row.appendChild(
                document.createTextNode(String(value))
            );

            details.appendChild(row);
        });

        card.appendChild(details);

        // STATUS SELECTOR

        const statusSelect = document.createElement("select");

        statusSelect.className = "admin-status";

        const statuses = [
            "pending",
            "under_review",
            "verified",
            "rejected"
        ];

        statuses.forEach(status => {

            const option = document.createElement("option");

            option.value = status;

            option.textContent =
                status.replace("_", " ").toUpperCase();

            statusSelect.appendChild(option);
        });

        statusSelect.value = complaint.status;

        card.appendChild(statusSelect);

        // UPDATE BUTTON

        const updateButton = document.createElement("button");

        updateButton.type = "button";

        updateButton.className = "submit-button";

        updateButton.textContent = "Update Status";

        updateButton.addEventListener("click", async function() {

            updateButton.disabled = true;

            updateButton.textContent = "Updating...";

            try {

                const stillAuthorised = await verifyAdmin();

                if (!stillAuthorised) {
                    throw new Error("Administrator access expired.");
                }

                const { error } = await supabaseClient
                    .from("complaints")
                    .update({
                        status: statusSelect.value
                    })
                    .eq("id", complaint.id);

                if (error) {
                    throw error;
                }

                alert("Complaint status updated successfully.");

                await loadComplaints();

            } catch (error) {

                alert("Update failed: " + error.message);

            } finally {

                updateButton.disabled = false;

                updateButton.textContent = "Update Status";
            }
        });

        card.appendChild(updateButton);

        complaintsList.appendChild(card);
    });
}


// ==========================================
// 12. REFRESH COMPLAINTS
// ==========================================

document
    .getElementById("refreshButton")
    .addEventListener("click", async function() {

        await loadComplaints();

    });


// ==========================================
// 13. LOGOUT
// ==========================================

document
    .getElementById("logoutButton")
    .addEventListener("click", async function() {

        const { error } = await supabaseClient.auth.signOut();

        if (error) {

            alert("Could not sign out: " + error.message);

            return;
        }

        returnToPublic();

    });


// ==========================================
// 14. AUTOMATIC SESSION RESTORATION
// ==========================================

checkSession();