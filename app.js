const API_BASE = "/api";

// ── HELPERS ───────────────────────────────────────────────
function getToken() { return localStorage.getItem("token"); }
function getUser() {
  try { return JSON.parse(localStorage.getItem("user") || "null"); }
  catch { return null; }
}

function logout() {
  localStorage.clear();
  window.location.href = "/login";
}

function logoutToAdmin() {
  localStorage.clear();
  window.location.href = "/login";
}

function showMessage(element, type, text) {
  if (!element) return;
  element.className = "alert " + (type === "success" ? "alert-success" : "alert-error");
  element.textContent = text;
}

// ── LOGIN ─────────────────────────────────────────────────
const loginForm = document.getElementById("loginForm");
if (loginForm) {
  loginForm.addEventListener("submit", async (e) => {
    e.preventDefault();
    const email    = document.getElementById("email").value.trim();
    const password = document.getElementById("password").value.trim();
    const msg      = document.getElementById("loginMsg");

    try {
      const res  = await fetch(`${API_BASE}/auth/login`, {
        method:  "POST",
        headers: { "Content-Type": "application/json" },
        body:    JSON.stringify({ email, password })
      });
      const data = await res.json();
      if (!res.ok) return showMessage(msg, "error", data.message || "Login failed");

      localStorage.setItem("token", data.token);
      localStorage.setItem("user",  JSON.stringify(data.user));
      showMessage(msg, "success", "Login successful!");

      setTimeout(() => {
        window.location.href = data.user.role === "admin" ? "/admin-dashboard" : "/dashboard";
      }, 1000);
    } catch (err) {
      showMessage(msg, "error", "Server error. Is backend running?");
    }
  });
}

// ── REGISTER ──────────────────────────────────────────────
const registerForm = document.getElementById("registerForm");
if (registerForm) {
  registerForm.addEventListener("submit", async (e) => {
    e.preventDefault();
    const msg = document.getElementById("registerMsg");
    const body = {
      name:       document.getElementById("name")?.value.trim(),
      rollNo:     document.getElementById("rollNo")?.value.trim(),
      department: document.getElementById("department")?.value.trim(),
      email:      document.getElementById("email")?.value.trim(),
      password:   document.getElementById("password")?.value.trim()
    };

    try {
      const res  = await fetch(`${API_BASE}/auth/register`, {
        method:  "POST",
        headers: { "Content-Type": "application/json" },
        body:    JSON.stringify(body)
      });
      const data = await res.json();
      if (!res.ok) return showMessage(msg, "error", data.message || "Registration failed");
      showMessage(msg, "success", "Registered successfully! Redirecting to login...");
      setTimeout(() => { window.location.href = "/login"; }, 1500);
    } catch (err) {
      showMessage(msg, "error", "Server error");
    }
  });
}

// ── FORGOT PASSWORD ───────────────────────────────────────
const forgotForm = document.getElementById("forgotForm");
if (forgotForm) {
  forgotForm.addEventListener("submit", async (e) => {
    e.preventDefault();
    const email     = document.getElementById("forgotEmail").value.trim();
    const msg       = document.getElementById("forgotMsg");
    const submitBtn = document.getElementById("submitBtn");

    try {
      const res  = await fetch(`${API_BASE}/auth/forgot-password`, {
        method:  "POST",
        headers: { "Content-Type": "application/json" },
        body:    JSON.stringify({ email })
      });
      const data = await res.json();

      if (res.ok) {
        document.getElementById("forgotEmail").disabled = true;
        submitBtn.disabled    = true;
        submitBtn.textContent = "Token Sent ✓";

        // Try copy token to clipboard
        const token = data.resetToken || data.token || "";
        if (token) {
          try { await navigator.clipboard.writeText(token); } catch {}
        }

        showMessage(msg, "success",
          "✅ Reset token sent to your email! Redirecting in 20 seconds...");

        // Show countdown bar if exists
        const barWrap = document.getElementById("barWrap");
        const barFill = document.getElementById("barFill");
        const countEl = document.getElementById("countNum");
        if (barWrap) barWrap.classList.add("show");
        if (barFill) setTimeout(() => { barFill.style.width = "0%"; }, 50);

        let secs = 20;
        if (countEl) countEl.textContent = secs;

        const timer = setInterval(() => {
          secs--;
          if (countEl) countEl.textContent = secs;
          if (secs <= 0) {
            clearInterval(timer);
            window.location.replace("/reset-password");
          }
        }, 1000);

      } else {
        showMessage(msg, "error", data.message || "Failed to generate token");
      }
    } catch (err) {
      showMessage(msg, "error", "Server connection failed");
    }
  });
}

// ── RESET PASSWORD ────────────────────────────────────────
const resetForm = document.getElementById("resetForm");
if (resetForm) {
  resetForm.addEventListener("submit", async (e) => {
    e.preventDefault();
    const email    = document.getElementById("resetEmail").value.trim();
    const token    = document.getElementById("resetToken").value.trim().toUpperCase();
    const password = document.getElementById("resetPassword").value.trim();
    const confirm  = document.getElementById("confirmResetPassword")?.value.trim() ||
                     document.getElementById("confirmPassword")?.value.trim();
    const msg      = document.getElementById("resetMsg");

    if (confirm && password !== confirm) {
      return showMessage(msg, "error", "Passwords do not match");
    }

    try {
      const res  = await fetch(`${API_BASE}/auth/reset-password`, {
        method:  "POST",
        headers: { "Content-Type": "application/json" },
        body:    JSON.stringify({ email, token, password })
      });
      const data = await res.json();

      if (res.ok) {
        showMessage(msg, "success", "✅ Password reset successful! Redirecting to login...");
        setTimeout(() => { window.location.href = "/login"; }, 2000);
      } else {
        showMessage(msg, "error", data.message || "Reset failed. Check your token.");
      }
    } catch (err) {
      showMessage(msg, "error", "Server connection failed");
    }
  });
}

// ── STUDENT DASHBOARD ─────────────────────────────────────
async function loadStudentDashboard() {
  const container = document.getElementById("complaintList");
  if (!container) return;

  const user = getUser();
  if (user) {
    const welcomeEl = document.getElementById("welcomeText");
    if (welcomeEl) welcomeEl.textContent = `Welcome, ${user.name}`;
    const infoEl = document.getElementById("userInfo");
    if (infoEl) infoEl.textContent = `${user.email} • ${user.department || ""}`;
  }

  try {
    const res  = await fetch(`${API_BASE}/complaints/my`, {
      headers: { Authorization: `Bearer ${getToken()}` }
    });
    const data = await res.json();
    if (!res.ok) return container.innerHTML = `<p>${data.message}</p>`;

    const complaints = data.complaints || data;
    if (!complaints.length) {
      container.innerHTML = `<p style="color:#718096;text-align:center;padding:24px">
        No complaints yet. <a href="/complaint">Raise one now</a></p>`;
      return;
    }

    container.innerHTML = complaints.map(c => `
      <div class="complaint-admin-card" style="margin-bottom:14px">
        <div class="complaint-admin-head">
          <div>
            <h3>${c.title || "—"}</h3>
            <p style="font-size:.8rem;color:#718096">${c.ticketId || ""}</p>
          </div>
          <span class="badge">${c.status || "Pending"}</span>
        </div>
        <p><strong>Category:</strong> ${c.category || "—"}</p>
        <p><strong>Priority:</strong> ${c.priority || "—"}</p>
        <p><strong>Description:</strong> ${c.description || "—"}</p>
        ${c.imageUrl || c.attachment || c.image
          ? `<div style="margin-top:10px">
               <strong>Attachment:</strong><br>
               <img src="${c.imageUrl || c.attachment || c.image}"
                    alt="Complaint attachment"
                    style="max-width:100%;max-height:240px;border-radius:8px;
                           margin-top:6px;border:1px solid #e2e8f0;cursor:pointer"
                    onclick="window.open(this.src,'_blank')"
                    onerror="this.parentElement.innerHTML='<p style=color:#718096>Attachment not available</p>'" />
             </div>`
          : ""}
        ${c.adminRemark ? `<p style="margin-top:8px;color:#2b6cb0">
          <strong>Admin Remark:</strong> ${c.adminRemark}</p>` : ""}
      </div>
    `).join("");

  } catch (err) {
    container.innerHTML = "<p>Error loading complaints. Is backend running?</p>";
  }
}

// ── RAISE COMPLAINT ───────────────────────────────────────
const complaintForm = document.getElementById("complaintForm");
if (complaintForm) {
  complaintForm.addEventListener("submit", async (e) => {
    e.preventDefault();
    const msg       = document.getElementById("complaintMsg");
    const submitBtn = complaintForm.querySelector("button[type=submit]");

    const title       = document.getElementById("title").value.trim();
    const category    = document.getElementById("category").value;
    const priority    = document.getElementById("priority").value;
    const description = document.getElementById("description").value.trim();
    const imageFile   = document.getElementById("complaintImage")?.files[0];

    if (!title || !category || !priority || !description) {
      return showMessage(msg, "error", "Please fill in all required fields.");
    }

    // Use FormData so file is sent correctly
    const formData = new FormData();
    formData.append("title",       title);
    formData.append("category",    category);
    formData.append("priority",    priority);
    formData.append("description", description);
    if (imageFile) {
      formData.append("complaintImage", imageFile);
    }

    submitBtn.disabled    = true;
    submitBtn.textContent = "Submitting...";

    try {
      // ── IMPORTANT: Do NOT set Content-Type header with FormData ──
      const res  = await fetch(`${API_BASE}/complaints`, {
        method:  "POST",
        headers: { Authorization: `Bearer ${getToken()}` },
        body:    formData
      });
      const data = await res.json();

      if (res.ok) {
        showMessage(msg, "success",
          `✅ Complaint submitted! Ticket: ${data.complaint?.ticketId || data.ticketId || "Generated"}`);
        complaintForm.reset();
        setTimeout(() => { window.location.href = "/dashboard"; }, 2000);
      } else {
        showMessage(msg, "error", data.message || "Submission failed. Try again.");
        submitBtn.disabled    = false;
        submitBtn.textContent = "Submit Complaint";
      }
    } catch (err) {
      showMessage(msg, "error", "Server connection failed.");
      submitBtn.disabled    = false;
      submitBtn.textContent = "Submit Complaint";
    }
  });
}

// ── ADMIN DASHBOARD ───────────────────────────────────────
async function loadAdminComplaints() {
  const container = document.getElementById("adminComplaintList");
  if (!container) return;

  try {
    const res  = await fetch(`${API_BASE}/admin/complaints`, {
      headers: { Authorization: `Bearer ${getToken()}` }
    });
    const complaints = await res.json();
    if (!res.ok) return container.innerHTML = `<p>${complaints.message}</p>`;

    if (!complaints.length) {
      container.innerHTML = `<p style="text-align:center;color:#718096;padding:24px">
        No complaints yet.</p>`;
      return;
    }

    container.innerHTML = complaints.map(c => {
      // Support multiple possible field names for attachment
      const attachUrl = c.imageUrl || c.attachment || c.image || c.fileUrl || null;

      return `
      <div class="complaint-admin-card">
        <div class="complaint-admin-head">
          <div>
            <h3>${c.title || "—"}</h3>
            <p style="font-size:.8rem;color:#718096;margin-top:2px">${c.ticketId || ""}</p>
          </div>
          <span class="badge">${c.status || "Pending"}</span>
        </div>

        <!-- Student Info -->
        <p><strong>Student:</strong> ${c.studentName || c.student?.name || c.raisedBy?.name || "—"}</p>
        <p><strong>Email:</strong>   ${c.studentEmail || c.student?.email || c.raisedBy?.email || "—"}</p>
        <p><strong>Department:</strong> ${c.department || c.student?.department || c.raisedBy?.department || "—"}</p>

        <!-- Complaint Details -->
        <p><strong>Category:</strong>    ${c.category    || "—"}</p>
        <p><strong>Priority:</strong>    ${c.priority    || "—"}</p>
        <p><strong>Description:</strong> ${c.description || "—"}</p>

        <!-- ── ATTACHMENT ── -->
        ${attachUrl
          ? `<div style="margin-top:12px;padding:10px;background:#f0f9ff;
                         border:1px solid #bae6fd;border-radius:8px">
               <p style="font-weight:600;margin-bottom:6px;color:#0369a1">
                 📎 Attached File:</p>
               <img src="${attachUrl}"
                    alt="Complaint attachment"
                    style="max-width:100%;max-height:280px;border-radius:8px;
                           border:1px solid #e2e8f0;cursor:pointer;display:block"
                    onclick="window.open('${attachUrl}','_blank')"
                    onerror="this.style.display='none';
                             this.nextElementSibling.style.display='block'" />
               <a href="${attachUrl}" target="_blank"
                  style="display:none;color:#2563eb;font-size:.875rem;font-weight:600">
                 📄 View Attachment
               </a>
             </div>`
          : `<p style="margin-top:8px;color:#a0aec0;font-size:.85rem">
               📎 No attachment</p>`
        }

        ${c.adminRemark
          ? `<p style="margin-top:8px;color:#2b6cb0;font-size:.875rem">
               <strong>Admin Remark:</strong> ${c.adminRemark}</p>`
          : ""}

        <!-- Admin Controls -->
        <div class="admin-controls" style="margin-top:14px">
          <select id="status-${c._id}">
            <option value="Pending"     ${c.status==="Pending"     ? "selected":""}>Pending</option>
            <option value="In Progress" ${c.status==="In Progress" ? "selected":""}>In Progress</option>
            <option value="Resolved"    ${c.status==="Resolved"    ? "selected":""}>Resolved</option>
          </select>
          <input type="text" id="remark-${c._id}"
                 placeholder="Admin remark"
                 value="${c.adminRemark || ""}"
                 style="flex:1;padding:8px 12px;border:1.5px solid #cbd5e0;
                        border-radius:8px;font-size:.875rem" />
          <button class="btn btn-primary"
                  onclick="updateStatus('${c._id}')">Update</button>
          <button class="btn btn-danger"
                  onclick="deleteComplaint('${c._id}')"
                  style="background:#e53e3e;color:#fff">Delete</button>
        </div>
      </div>`;
    }).join("");

  } catch (err) {
    console.error("Admin load error:", err);
    container.innerHTML = "<p>Error loading complaints. Is backend running?</p>";
  }
}

// ── UPDATE STATUS ─────────────────────────────────────────
async function updateStatus(id) {
  const status = document.getElementById(`status-${id}`)?.value;
  const remark = document.getElementById(`remark-${id}`)?.value || "";

  try {
    const res = await fetch(`${API_BASE}/admin/complaints/${id}/status`, {
      method:  "PUT",
      headers: {
        "Content-Type": "application/json",
        Authorization:  `Bearer ${getToken()}`
      },
      body: JSON.stringify({ status, adminRemark: remark })
    });

    if (res.ok) {
      alert(`✅ Status updated to "${status}"`);
      loadAdminComplaints();
    } else {
      const data = await res.json();
      alert("Update failed: " + (data.message || "Unknown error"));
    }
  } catch (err) {
    alert("Update failed. Check connection.");
  }
}

// ── DELETE COMPLAINT ──────────────────────────────────────
async function deleteComplaint(id) {
  if (!confirm("Delete this complaint permanently?")) return;
  try {
    const res = await fetch(`${API_BASE}/admin/complaints/${id}`, {
      method:  "DELETE",
      headers: { Authorization: `Bearer ${getToken()}` }
    });
    if (res.ok) {
      alert("✅ Complaint deleted");
      loadAdminComplaints();
    } else {
      alert("Delete failed");
    }
  } catch (err) {
    alert("Delete failed");
  }
}

// ── AUTO-INIT ─────────────────────────────────────────────
if (document.getElementById("adminDashboardPage")) loadAdminComplaints();
if (document.getElementById("studentDashboardPage")) loadStudentDashboard();
