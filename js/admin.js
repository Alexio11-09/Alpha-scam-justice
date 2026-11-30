// ALPHA SCAM JUSTICE
// Secure administrator dashboard

const supabaseClient = window.supabase.createClient(
    SUPABASE_URL,
    SUPABASE_ANON_KEY
);

const loginSection = document.getElementById("loginSection");
const dashboardSection = document.getElementById("dashboardSection");

const loginForm = document.getElementById("loginForm");
const loginMessage = document.getElementById("loginMessage");

const dashboardMessage = document.getElementById("dashboardMessage");
const complaintsList = document.getElementById("complaintsList");

const loginButton = loginForm.querySelector('button[type="submit"]');

function showLogin() {
    loginSection.style.display = "block";
    dashboardSection.style.display = "none";
}

function showDashboard(user) {
    loginSection.style.display = "none";
    dashboardSection.style.display = "block";

    document.getElementById("adminWelcome").textContent =
        "Logged in as " + user.email;
}

// CHECK ADMIN SESSION

async function checkSession() {
    const { data, error } = await supabaseClient.auth.getUser();

    if (error || !data.user) {
        showLogin();
        return;
    }

    const { data: isAdmin, error: adminError } =
        await supabaseClient.rpc("is_complaint_admin");

    if (adminError || !isAdmin) {
        await supabaseClient.auth.signOut();
        showLogin();
        loginMessage.textContent =
            "Access denied. Administrator account required.";
        return;
    }

    showDashboard(data.user);
    loadComplaints();
}

// LOGIN

loginForm.addEventListener("submit", async (event) => {
    event.preventDefault();

    loginButton.disabled = true;
    loginButton.textContent = "Signing in...";

    loginMessage.textContent = "";

    const email = document.getElementById("adminEmail").value.trim();
    const password = document.getElementById("adminPassword").value;

    try {
        const { data, error } =
            await supabaseClient.auth.signInWithPassword({
                email,
                password
            });

        if (error) throw error;

        const { data: isAdmin, error: adminError } =
            await supabaseClient.rpc("is_complaint_admin");

        if (adminError || !isAdmin) {
            await supabaseClient.auth.signOut();
            throw new Error("This account is not authorised as an administrator.");
        }

        showDashboard(data.user);
        loginForm.reset();

        loadComplaints();

    } catch (error) {
        loginMessage.textContent = error.message;

    } finally {
        loginButton.disabled = false;
        loginButton.textContent = "Login";
    }
});

// LOAD COMPLAINTS

async function loadComplaints() {
    complaintsList.innerHTML = "";
    dashboardMessage.textContent = "Loading complaints...";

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
        complaintsList.innerHTML = `
            <div class="complaint-form">
                <p>No complaints have been submitted yet.</p>
            </div>
        `;
        return;
    }

    data.forEach((complaint) => {

        const card = document.createElement("article");
        card.className = "complaint-form";

        const heading = document.createElement("h2");
        heading.textContent = complaint.report_code;

        const details = document.createElement("div");
        details.className = "form-footer";

        const fields = [
            ["Reported number", complaint.reported_phone],
            ["Category", complaint.category],
            ["Incident date", complaint.incident_date || "Not provided"],
            ["Description", complaint.description],
            ["Reporter", complaint.reporter_name || "Not provided"],
            ["Email", complaint.contact_email || "Not provided"],
            ["Submitted", new Date(complaint.created_at).toLocaleString()],
            ["Status", complaint.status]
        ];

        fields.forEach(([label, value]) => {
            const row = document.createElement("p");
            const strong = document.createElement("strong");

            strong.textContent = label + ": ";

            row.appendChild(strong);
            row.appendChild(document.createTextNode(String(value)));

            details.appendChild(row);
        });

        const statusSelect = document.createElement("select");
        statusSelect.className = "admin-status";

        ["pending", "under_review", "verified", "rejected"].forEach(status => {
            const option = document.createElement("option");
            option.value = status;
            option.textContent = status.replace("_", " ").toUpperCase();
            statusSelect.appendChild(option);
        });

        statusSelect.value = complaint.status;

        const updateButton = document.createElement("button");
        updateButton.type = "button";
        updateButton.className = "submit-button";
        updateButton.textContent = "Update Status";

        updateButton.addEventListener("click", async () => {

            updateButton.disabled = true;
            updateButton.textContent = "Updating...";

            const { error } = await supabaseClient
                .from("complaints")
                .update({ status: statusSelect.value })
                .eq("id", complaint.id);

            if (error) {
                alert("Update failed: " + error.message);
            } else {
                alert("Complaint status updated.");
                loadComplaints();
            }

            updateButton.disabled = false;
            updateButton.textContent = "Update Status";
        });

        card.appendChild(heading);
        card.appendChild(details);
        card.appendChild(statusSelect);
        card.appendChild(updateButton);

        complaintsList.appendChild(card);
    });
}

// REFRESH

document.getElementById("refreshButton").addEventListener("click", () => {
    loadComplaints();
});

// LOGOUT

document.getElementById("logoutButton").addEventListener("click", async () => {
    await supabaseClient.auth.signOut();

    complaintsList.innerHTML = "";
    dashboardMessage.textContent = "";

    showLogin();
});

// INITIALISE

checkSession();