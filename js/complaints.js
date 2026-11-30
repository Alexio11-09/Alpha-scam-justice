// © 2026 ALPHA SCAM JUSTICE
// Complaint Submission + Secure Evidence Upload

"use strict";

const supabaseClient = window.supabase.createClient(
    SUPABASE_URL,
    SUPABASE_ANON_KEY
);

const complaintForm = document.getElementById("complaintForm");

const evidenceInput = document.getElementById("evidence");

const submitButton = complaintForm.querySelector(
    'button[type="submit"]'
);

const MAX_FILE_SIZE = 5 * 1024 * 1024;

const ALLOWED_TYPES = [
    "image/jpeg",
    "image/png",
    "image/webp",
    "application/pdf"
];


// ==========================================
// SUBMIT COMPLAINT
// ==========================================

complaintForm.addEventListener("submit", async function(event) {

    event.preventDefault();

    submitButton.disabled = true;
    submitButton.textContent = "Submitting...";

    try {

        const phone = document.getElementById("phone").value.trim();

        const category = document.getElementById("category").value;

        const date = document.getElementById("date").value || null;

        const description = document
            .getElementById("description")
            .value.trim();

        const reporter = document
            .getElementById("reporter")
            .value.trim();

        const email = document
            .getElementById("email")
            .value.trim();

        const consent = document.getElementById("consent").checked;

        const evidence = evidenceInput.files[0];

        // VALIDATION

        if (!consent) {
            throw new Error("Please accept the submission declaration.");
        }

        if (description.length < 30 || description.length > 3000) {
            throw new Error("Description must contain 30–3000 characters.");
        }

        if (!/^\+?[0-9\s()-]{7,20}$/.test(phone)) {
            throw new Error("Please enter a valid phone number.");
        }

        if (evidence) {

            if (!ALLOWED_TYPES.includes(evidence.type)) {
                throw new Error("Unsupported evidence file type.");
            }

            if (evidence.size > MAX_FILE_SIZE) {
                throw new Error("Evidence file must not exceed 5 MB.");
            }
        }

        // GENERATE REFERENCE

        const reportCode =
            "ASJ-" + crypto.randomUUID()
                .replace(/-/g, "")
                .substring(0, 10)
                .toUpperCase();

        let evidencePath = null;

        // UPLOAD EVIDENCE FIRST

        if (evidence) {

            const extensionMap = {
                "image/jpeg": "jpg",
                "image/png": "png",
                "image/webp": "webp",
                "application/pdf": "pdf"
            };

            const extension = extensionMap[evidence.type];

            const filePath =
                "reports/" +
                reportCode +
                "/" +
                crypto.randomUUID() +
                "." +
                extension;

            const { data: uploadData, error: uploadError } =
                await supabaseClient.storage
                    .from("complaint-evidence")
                    .upload(filePath, evidence, {
                        cacheControl: "3600",
                        contentType: evidence.type,
                        upsert: false
                    });

            if (uploadError) {
                throw uploadError;
            }

            evidencePath = uploadData.path;
        }

        // SAVE COMPLAINT

        const { error: insertError } = await supabaseClient
            .from("complaints")
            .insert({
                report_code: reportCode,
                reported_phone: phone,
                category: category,
                incident_date: date,
                description: description,
                reporter_name: reporter || null,
                contact_email: email || null,
                evidence_path: evidencePath,
                status: "pending"
            });

        if (insertError) {
            throw insertError;
        }

        // SUCCESS

        complaintForm.reset();

        alert(
            "Complaint submitted successfully!\n\n" +
            "Your reference number is:\n" +
            reportCode +
            "\n\nYour complaint will be reviewed."
        );

    } catch (error) {

        console.error("Submission error:", error);

        alert("Submission failed: " + error.message);

    } finally {

        submitButton.disabled = false;
        submitButton.textContent = "Submit Complaint";

    }

});