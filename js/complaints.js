// © 2026 ALPHA
// ALPHA SCAM JUSTICE
// Complaint submission system

const supabaseClient = window.supabase.createClient(
    SUPABASE_URL,
    SUPABASE_ANON_KEY
);

const complaintForm = document.getElementById("complaintForm");

if (complaintForm) {
    complaintForm.addEventListener("submit", async (event) => {
        event.preventDefault();

        const submitButton = complaintForm.querySelector(
            'button[type="submit"]'
        );

        const phone = document.getElementById("phone").value.trim();
        const category = document.getElementById("category").value;
        const date = document.getElementById("date").value;
        const description = document.getElementById("description").value.trim();
        const reporter = document.getElementById("reporter").value.trim();
        const email = document.getElementById("email").value.trim();
        const consent = document.getElementById("consent").checked;

        if (!consent) {
            alert("Please agree to the submission terms.");
            return;
        }

        if (description.length < 30 || description.length > 3000) {
            alert("Your description must contain between 30 and 3000 characters.");
            return;
        }

        const phonePattern = /^[+0-9][0-9 ()-]{5,24}$/;

        if (!phonePattern.test(phone)) {
            alert("Please enter a valid WhatsApp number.");
            return;
        }

        // Generate a reference code in the browser.
        // This avoids needing public permission to read database records.

        const randomCode = crypto.randomUUID()
            .replace(/-/g, "")
            .substring(0, 10)
            .toUpperCase();

        const reportCode = `ASJ-${randomCode}`;

        const complaint = {
            report_code: reportCode,
            reported_phone: phone,
            category: category,
            incident_date: date || null,
            description: description,
            reporter_name: reporter || null,
            contact_email: email || null,
            status: "pending"
        };

        try {
            submitButton.disabled = true;
            submitButton.textContent = "Submitting...";

            const { error } = await supabaseClient
                .from("complaints")
                .insert([complaint]);

            if (error) {
                throw error;
            }

            complaintForm.reset();

            alert(
                "Complaint submitted successfully!\n\n" +
                "Your reference number is: " + reportCode +
                "\n\nStatus: Pending review.\n\n" +
                "Keep this reference number for your records."
            );

        } catch (error) {
            console.error("Complaint submission error:", error);

            alert(
                "Your complaint could not be submitted.\n\n" +
                "Please check your internet connection and try again."
            );

        } finally {
            submitButton.disabled = false;
            submitButton.textContent = "Submit Complaint";
        }
    });
}