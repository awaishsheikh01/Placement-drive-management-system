// ======================= CONFIG =======================
const API_BASE = "http://localhost:5000";

// ----------- Helper: get elements safely -------------
function $(id) {
  return document.getElementById(id);
}

// ----------- Admin token storage ----------------------
function getAdminToken() {
  return localStorage.getItem("pdms_admin_token");
}
function setAdminToken(token) {
  if (token) localStorage.setItem("pdms_admin_token", token);
  else localStorage.removeItem("pdms_admin_token");
}

// ----------- Secure fetch for admin routes -----------
async function secureFetch(url, options = {}) {
  const token = getAdminToken();
  if (!token) throw new Error("Not logged in as admin");

  const headers = options.headers || {};
  headers["Authorization"] = "Bearer " + token;
  options.headers = headers;

  const res = await fetch(url, options);
  if (res.status === 401 || res.status === 403) {
    setAdminToken(null);
    throw new Error("Session expired. Please log in again.");
  }
  return res;
}

// ----------- Company token storage ----------------------
function getCompanyToken() {
  return localStorage.getItem("pdms_company_token");
}
function setCompanyToken(token) {
  if (token) localStorage.setItem("pdms_company_token", token);
  else localStorage.removeItem("pdms_company_token");
}

// Secure fetch for company
async function companySecureFetch(url, options = {}) {
  const token = getCompanyToken();
  if (!token) throw new Error("Not logged in as company");

  const headers = options.headers || {};
  headers["Authorization"] = "Bearer " + token;
  options.headers = headers;

  const res = await fetch(url, options);
  if (res.status === 401 || res.status === 403) {
    setCompanyToken(null);
    throw new Error("Company session expired. Please log in again.");
  }
  return res;
}

// =====================================================
// PAGE INITIALISERS
// =====================================================

// ---------- Home page ----------
// ---------- Home page ----------
function initHomePage() {
  const studentPanel = $("studentPanel");
  const companyPanel = $("companyPanel");
  const adminPanel = $("adminPanel");

  // ✅ Student → go to LOGIN page
  if (studentPanel) {
    studentPanel.addEventListener("click", () => {
      window.location.href = "student-login.html";
    });
  }

  // Company → login
  if (companyPanel) {
    companyPanel.addEventListener("click", () => {
      window.location.href = "company-login.html";
    });
  }

  // Admin → login
  if (adminPanel) {
    adminPanel.addEventListener("click", () => {
      window.location.href = "admin-login.html";
    });
  }
}

// ---------- Skill Accordions (Student Register Page) ----------
function initAccordions() {
  const buttons = document.querySelectorAll(".accordion-btn");

  buttons.forEach((btn) => {
    btn.addEventListener("click", () => {
      const content = btn.nextElementSibling;

      content.classList.toggle("hidden");

      const arrow = btn.querySelector(".rotate-icon");
      if (content.classList.contains("hidden")) {
        arrow.style.transform = "rotate(0deg)";
      } else {
        arrow.style.transform = "rotate(180deg)";
      }
    });
  });
}

// ---------- Student Register page ----------
function initStudentRegisterPage() {
  console.log("initStudentRegisterPage() called");
  initAccordions();

  const form = $("studentRegisterForm");
  const backBtn = $("backToHome");

  if (backBtn) {
    backBtn.addEventListener("click", () => {
      window.location.href = "index.html";
    });
  }

  if (!form) {
    console.warn("studentRegisterForm NOT found on this page");
    return;
  }

  form.addEventListener("submit", async (e) => {
    e.preventDefault();
    console.log("✅ Student register form SUBMIT handler fired");

    try {
      const selectedSkills = Array.from(
        document.querySelectorAll('input[name="skills"]:checked'),
      ).map((cb) => cb.value);

      const formData = new FormData(form);
      formData.delete("skills");
      selectedSkills.forEach((skill) => formData.append("skills", skill));

      // try to send data (if backend fails, we still redirect)
      const res = await fetch(`${API_BASE}/api/students`, {
        method: "POST",
        body: formData,
      });
      const data = await res.json();
      console.log("Student API response:", res.status, data);
    } catch (err) {
      console.error("Error while submitting student form:", err);
    }

    // 👉 ALWAYS redirect, no matter what
    console.log("➡ Forcing redirect to student-login.html");
    window.location.href = "student-login.html"; // go to login after registration
  });
}

// ---------- Placement Drives page ----------
function initPlacementDrivesPage() {
  const backHome = $("backToHomeFromDrives");
  if (backHome) {
    backHome.addEventListener("click", () => {
      // go back to home page
      window.location.href = "index.html"; // change if your home is FrontView.html
    });
  }

  const drivesContainer = $("drivesList");
  if (!drivesContainer) return;

  drivesContainer.innerHTML = `<p class="text-center text-gray-500">Loading placement drives...</p>`;

  fetch(`${API_BASE}/api/public/placement-drives`)
    .then((res) => res.json())
    .then((drives) => {
      // ✅ only keep approved drives (isApproved === true)
      let approvedDrives = Array.isArray(drives) ? drives : [];
      approvedDrives = approvedDrives.filter(
        (d) => d.isApproved === true || d.isApproved === undefined,
      );
      // (if backend already returns only approved, this filter does nothing harmful)

      if (!approvedDrives.length) {
        drivesContainer.innerHTML = `<p class="text-center text-gray-500">No approved placement drives available right now.</p>`;
        return;
      }

      drivesContainer.innerHTML = "";

      approvedDrives.forEach((drive) => {
        const branches = Array.isArray(drive.eligibleBranches)
          ? drive.eligibleBranches.join(", ")
          : "";
        const dateStr = drive.driveDate
          ? new Date(drive.driveDate).toLocaleDateString()
          : "—";

        const card = document.createElement("div");

        // ⭐ SEARCH + FILTER KE LIYE DATA ATTRIBUTES ADD KARO
        card.dataset.name = drive.companyName || "";
        card.dataset.role = drive.jobRole || "";
        card.dataset.date = drive.driveDate || "";

        // ⭐ card ko drive-card class bhi do
        card.className =
          "bg-gray-50 border border-gray-200 rounded-2xl px-5 sm:px-6 py-4 shadow-sm flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 drive-card";

        card.innerHTML = `
  <div class="space-y-1 text-sm sm:text-base">
    <h3 class="text-lg sm:text-xl font-extrabold text-teal-700 tracking-wide">
      ${drive.companyName?.toUpperCase() || "COMPANY"}
    </h3>

    <p class="text-gray-800"><span class="font-semibold">Role:</span> ${drive.jobRole || "—"}</p>
    <p class="text-gray-800"><span class="font-semibold">Package:</span> ${drive.package || "—"} LPA</p>
    <p class="text-gray-800"><span class="font-semibold">Branches:</span> ${branches || "—"}</p>
    <p class="text-gray-800"><span class="font-semibold">Drive Date:</span> ${dateStr}</p>
  </div>

  <div class="sm:self-center">
    <button
      class="apply-btn bg-green-600 hover:bg-green-700 text-white font-semibold px-6 py-2 rounded-full shadow-md hover:shadow-lg transition-all duration-200"
    >
      Apply
    </button>
  </div>
`;

        const applyBtn = card.querySelector(".apply-btn");
        applyBtn.addEventListener("click", () => {
          // store which drive student applied for (if you need it later)
          if (drive._id) {
            localStorage.setItem("pdms_selected_drive", drive._id);
          }

          // you already made student register -> redirect to student-drives
          // Here we can send student to quiz OR another page.
          // Keeping your old behaviour:
          window.location.href = "quiz.html";
        });

        drivesContainer.appendChild(card);
      });
    })
    .catch((err) => {
      console.error(err);
      drivesContainer.innerHTML = `<p class="text-center text-red-600">Error loading drives. Please try again.</p>`;
    });
}

// ---------- Student Login Page ----------
function initStudentLoginPage() {
  const form = $("studentLoginForm");
  const msg = $("studentLoginMsg");
  const backBtn = $("backFromStudentLogin");

  // Back to home
  if (backBtn) {
    backBtn.addEventListener("click", () => {
      window.location.href = "index.html";
    });
  }

  if (!form) return;

  form.addEventListener("submit", async (e) => {
    e.preventDefault();

    if (msg) {
      msg.classList.add("hidden");
      msg.classList.remove("text-red-600", "text-green-600");
      msg.textContent = "";
    }

    // ⚠️ IDs must match student-login.html
    const enrollmentNo = $("studentLoginEnrollment").value.trim();
    const password = $("studentLoginPassword").value.trim();

    try {
      const res = await fetch(`${API_BASE}/api/student/login`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ enrollmentNo, password }),
      });

      const data = await res.json();
      if (!res.ok) throw new Error(data.message || "Login failed");

      // store student token
      localStorage.setItem("pdms_student_token", data.token);

      // 🔹 NEW: store name & email for quiz auto-fill
      if (data.student) {
        localStorage.setItem("pdms_student_name", data.student.name || "");
        localStorage.setItem("pdms_student_email", data.student.email || "");
      }

      if (msg) {
        msg.textContent = "Login successful!";
        msg.classList.remove("hidden");
        msg.classList.add("text-green-600");
      }

      setTimeout(() => {
        window.location.href = "student-drives.html";
      }, 700);
    } catch (err) {
      console.error(err);
      if (msg) {
        msg.textContent = err.message || "You entered wrong password.";
        msg.classList.remove("hidden");
        msg.classList.add("text-red-600");
      }
    }
  });
}

// ---------- Company login page ----------
function initCompanyLoginPage() {
  const form = $("companyLoginForm");
  const msg = $("companyLoginMsg");
  const backBtn = $("backFromCompanyLogin");

  if (backBtn) {
    backBtn.addEventListener("click", () => {
      window.location.href = "index.html";
    });
  }

  if (!form) return;

  form.addEventListener("submit", async (e) => {
    e.preventDefault();
    if (msg) {
      msg.classList.add("hidden");
      msg.classList.remove("text-red-600", "text-green-600");
    }

    const email = $("companyLoginEmail").value.trim();
    const password = $("companyLoginPassword").value.trim();

    try {
      const res = await fetch(`${API_BASE}/api/company/login`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, password }),
      });

      const data = await res.json();
      if (!res.ok) throw new Error(data.message || "Login failed");

      setCompanyToken(data.token);
      if (msg) {
        msg.textContent = "Login successful!";
        msg.classList.remove("hidden");
        msg.classList.add("text-green-500");
      }

      // ✅ after successful login → go to create quiz page
      setTimeout(() => {
        window.location.href = "company-create-quiz.html";
      }, 700);
    } catch (err) {
      console.error(err);
      if (msg) {
        msg.textContent = err.message || "Invalid credentials";
        msg.classList.remove("hidden");
        msg.classList.add("text-red-600");
      }

      // ❗ DO NOT REDIRECT ANYWHERE
      // Stay on this page
    }
  });
}

// ---------- Admin login page ----------
function initAdminLoginPage() {
  const form = $("adminLoginForm");
  const msg = $("adminLoginMsg");

  const backBtn = $("backFromAdminLogin");
  if (backBtn) {
    backBtn.addEventListener("click", () => {
      window.location.href = "index.html";
    });
  }

  const togglePassword = $("togglePassword");
  const adminPassword = $("adminPassword");
  const eyeIcon = $("eyeIcon");

  if (togglePassword && adminPassword && eyeIcon) {
    const eyeOpen = `
      <svg xmlns="http://www.w3.org/2000/svg" class="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
        <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" />
        <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2"
          d="M2.458 12C3.732 7.943 7.523 5 12 
          5c4.477 0 8.268 2.943 9.542 7-1.274 4.057-5.065 7-9.542 
          7-4.477 0-8.268-2.943-9.542-7z" />
      </svg>
    `;
    const eyeClosed = `
      <svg xmlns="http://www.w3.org/2000/svg" class="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
        <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2"
          d="M13.875 18.825A10.05 10.05 0 0112 19c-4.477 
          0-8.268-2.943-9.542-7a9.97 9.97 0 
          012.777-4.249M6.62 6.62A9.955 9.955 0 
          0112 5c4.477 0 8.268 2.943 9.542 
          7a9.968 9.968 0 01-4.043 5.305M15 
          12a3 3 0 00-5.197-2.055M3 3l18 18" />
      </svg>
    `;

    togglePassword.addEventListener("click", () => {
      const type = adminPassword.type === "password" ? "text" : "password";
      adminPassword.type = type;
      eyeIcon.innerHTML = type === "password" ? eyeOpen : eyeClosed;
    });
  }

  if (!form) return;

  form.addEventListener("submit", async (e) => {
    e.preventDefault();
    if (msg) {
      msg.classList.add("hidden");
      msg.classList.remove("text-red-600", "text-green-600");
    }

    const email = $("adminEmail").value.trim();
    const password = $("adminPassword").value.trim();

    try {
      const res = await fetch(`${API_BASE}/api/admin/login`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, password }),
      });

      const data = await res.json();
      if (!res.ok) throw new Error(data.message || "Login failed");

      setAdminToken(data.token);
      if (msg) {
        msg.textContent = "Login successful!";
        msg.classList.remove("hidden");
        msg.classList.add("text-green-600");
      }

      setTimeout(() => {
        window.location.href = "admin-panel.html";
      }, 700);
    } catch (err) {
      console.error(err);
      if (msg) {
        msg.textContent = err.message || "Login failed";
        msg.classList.remove("hidden");
        msg.classList.add("text-red-600");
      }
    }
  });
}

// ---------- Admin panel page ----------
function initAdminPanelPage() {
  const token = getAdminToken();
  if (!token) {
    window.location.href = "admin-login.html";
    return;
  }

  const studentsTableBody = $("studentsTableBody");
  const companiesTableBody = $("companiesTableBody");
  const studentsSection = $("studentsSection");
  const companiesSection = $("companiesSection");

  const viewStudentsBtn = $("viewStudentsBtn");
  const viewCompaniesBtn = $("viewCompaniesBtn");
  const logoutBtn = $("adminLogoutBtn");
  const backBtn = $("backAdminBtn");

  function hideSections() {
    if (studentsSection) studentsSection.classList.add("hidden");
    if (companiesSection) companiesSection.classList.add("hidden");
  }

  if (backBtn) {
    backBtn.addEventListener("click", () => {
      window.location.href = "index.html";
    });
  }

  if (logoutBtn) {
    logoutBtn.addEventListener("click", () => {
      setAdminToken(null);
      window.location.href = "admin-login.html";
    });
  }

  if (viewStudentsBtn) {
    viewStudentsBtn.addEventListener("click", async () => {
      hideSections();
      if (!studentsSection) return;
      studentsSection.classList.remove("hidden");
      await loadStudents();
    });
  }

  if (viewCompaniesBtn) {
    viewCompaniesBtn.addEventListener("click", async () => {
      hideSections();
      if (!companiesSection) return;
      companiesSection.classList.remove("hidden");
      await loadCompanies();
    });
  }

  // -------- loadStudents ----------
  async function loadStudents() {
    if (!studentsTableBody) return;
    studentsTableBody.innerHTML = `<tr><td class="px-4 py-3" colspan="7">Loading...</td></tr>`;
    try {
      const res = await secureFetch(`${API_BASE}/api/students`);
      const students = await res.json();

      if (!students.length) {
        studentsTableBody.innerHTML = `<tr><td class="px-4 py-3" colspan="7">No students found.</td></tr>`;
        return;
      }

      studentsTableBody.innerHTML = students
        .map((s) => {
          const skills = Array.isArray(s.skills) ? s.skills.join(", ") : "";
          const resumeLink = s.resumePath
            ? `<a href="${API_BASE}/${s.resumePath}" target="_blank" class="text-teal-600 underline">View</a>`
            : "—";

          return `
            <tr class="border-t">
              <td class="px-4 py-2">${s.name}</td>
              <td class="px-4 py-2">${s.email}</td>
              <td class="px-4 py-2">${s.branch}</td>
              <td class="px-4 py-2">${s.year}</td>
              <td class="px-4 py-2 text-xs">${skills}</td>
              <td class="px-4 py-2">${resumeLink}</td>
              <td class="px-4 py-2">
                <button
                  class="text-xs px-3 py-1 rounded-full bg-red-100 text-red-700 hover:bg-red-200"
                  data-id="${s._id}"
                >
                  Delete
                </button>
              </td>
            </tr>
          `;
        })
        .join("");

      studentsTableBody.querySelectorAll("button[data-id]").forEach((btn) => {
        btn.addEventListener("click", async () => {
          const id = btn.getAttribute("data-id");
          if (!confirm("Delete this student?")) return;
          try {
            const res = await secureFetch(`${API_BASE}/api/students/${id}`, {
              method: "DELETE",
            });
            const data = await res.json();
            if (!res.ok) throw new Error(data.message || "Delete failed");

            alert("Student deleted successfully.");

            // 👇 Go back to main admin view (like 2nd image)
            hideSections();
            window.scrollTo({ top: 0, behavior: "smooth" });
          } catch (err) {
            console.error(err);
            alert(err.message || "Error deleting student");
          }
        });
      });
    } catch (err) {
      console.error(err);
      studentsTableBody.innerHTML = `<tr><td class="px-4 py-3 text-red-600" colspan="7">${err.message}</td></tr>`;
    }
  }

  // -------- loadCompanies ----------
  async function loadCompanies() {
    if (!companiesTableBody) return;
    companiesTableBody.innerHTML = `<tr><td class="px-4 py-3" colspan="8">Loading...</td></tr>`;
    try {
      const res = await secureFetch(`${API_BASE}/api/companies`);
      const companies = await res.json();

      if (!companies.length) {
        companiesTableBody.innerHTML = `<tr><td class="px-4 py-3" colspan="8">No company drives found.</td></tr>`;
        return;
      }

      companiesTableBody.innerHTML = companies
        .map((c) => {
          const branches = Array.isArray(c.eligibleBranches)
            ? c.eligibleBranches.join(", ")
            : "";
          const driveDate = c.driveDate
            ? new Date(c.driveDate).toLocaleDateString()
            : "—";
          const statusText = c.isApproved ? "Approved" : "Pending";
          const statusColor = c.isApproved
            ? "text-green-600"
            : "text-yellow-600";
          const btnLabel = c.isApproved ? "Unapprove" : "Approve";

          return `
            <tr class="border-t">
              <td class="px-4 py-2">${c.companyName}</td>
              <td class="px-4 py-2">${c.companyEmail}</td>
              <td class="px-4 py-2">${c.jobRole}</td>
              <td class="px-4 py-2">${c.package}</td>
              <td class="px-4 py-2 text-xs">${branches}</td>
              <td class="px-4 py-2">${driveDate}</td>
              <td class="px-4 py-2 ${statusColor} font-semibold">${statusText}</td>
              <td class="px-4 py-2 space-x-2">
                <button
                  class="text-xs px-3 py-1 rounded-full ${
                    c.isApproved
                      ? "bg-red-100 text-red-700"
                      : "bg-green-100 text-green-700"
                  }"
                  data-action="toggle"
                  data-id="${c._id}"
                >
                  ${btnLabel}
                </button>
                <button
                  class="text-xs px-3 py-1 rounded-full bg-red-100 text-red-700 hover:bg-red-200"
                  data-action="delete"
                  data-id="${c._id}"
                >
                  Delete
                </button>
              </td>
            </tr>
          `;
        })
        .join("");

      companiesTableBody.querySelectorAll("button[data-id]").forEach((btn) => {
        const id = btn.getAttribute("data-id");
        const action = btn.getAttribute("data-action");

        if (action === "toggle") {
          btn.addEventListener("click", async () => {
            try {
              const res = await secureFetch(
                `${API_BASE}/api/companies/${id}/toggle-approval`,
                { method: "PATCH" },
              );
              const data = await res.json();
              if (!res.ok) throw new Error(data.message || "Update failed");
              await loadCompanies();
            } catch (err) {
              console.error(err);
              alert(err.message || "Error updating status");
            }
          });
        } else if (action === "delete") {
          btn.addEventListener("click", async () => {
            if (!confirm("Delete this company drive?")) return;
            try {
              const res = await secureFetch(`${API_BASE}/api/companies/${id}`, {
                method: "DELETE",
              });
              const data = await res.json();
              if (!res.ok) throw new Error(data.message || "Delete failed");

              alert("Company drive deleted successfully.");

              // 👇 Back to main admin card
              hideSections();
              window.scrollTo({ top: 0, behavior: "smooth" });
            } catch (err) {
              console.error(err);
              alert(err.message || "Error deleting drive");
            }
          });
        }
      });
    } catch (err) {
      console.error(err);
      companiesTableBody.innerHTML = `<tr><td class="px-4 py-3 text-red-600" colspan="8">${err.message}</td></tr>`;
    }
  }
}

// ---------- Company dashboard page ----------
function initCompanyDashboardPage() {
  const token = getCompanyToken();
  if (!token) {
    window.location.href = "company-login.html";
    return;
  }

  const logoutBtn = $("companyLogoutBtn");
  if (logoutBtn) {
    logoutBtn.addEventListener("click", () => {
      setCompanyToken(null);
      window.location.href = "company-login.html";
    });
  }

  // ⭐⭐⭐ ADD CREATE QUIZ BUTTON HANDLER HERE ⭐⭐⭐
  const createQuizBtn = $("companyCreateQuizBtn");
  if (createQuizBtn) {
    createQuizBtn.addEventListener("click", () => {
      window.location.href = "company-create-quiz.html";
    });
  }
  // ⭐⭐⭐ END OF INSERT ⭐⭐⭐

  const nameSpan = $("companyWelcomeName");
  const drivesContainer = $("companyDrivesContainer");
  const loadingText = $("companyDrivesLoading");

  // Stats elements
  const statTotal = $("statTotalDrives");
  const statApproved = $("statApprovedDrives");
  const statPending = $("statPendingDrives");
  const statApplicants = $("statTotalApplicants");

  // Load profile
  companySecureFetch(`${API_BASE}/api/company/me`)
    .then((res) => res.json())
    .then((company) => {
      if (nameSpan) nameSpan.textContent = company.companyName || "Company";
    })
    .catch((err) => console.error(err));

  // Load drives
  companySecureFetch(`${API_BASE}/api/company/my-drives`)
    .then((res) => res.json())
    .then((drives) => {
      if (!Array.isArray(drives)) drives = [];
      if (loadingText) loadingText.remove();

      if (!drives.length) {
        drivesContainer.innerHTML = `<p class="text-sm text-gray-500">You have not created any drives yet.</p>`;
        return;
      }

      let totalApplicants = 0;
      let approved = 0;
      let pending = 0;

      drivesContainer.innerHTML = "";
      drives.forEach((d) => {
        if (d.isApproved) approved++;
        else pending++;

        totalApplicants += d.applicantCount || 0;

        const branches = Array.isArray(d.eligibleBranches)
          ? d.eligibleBranches.join(", ")
          : "";
        const dateStr = d.driveDate
          ? new Date(d.driveDate).toLocaleDateString()
          : "—";

        const card = document.createElement("div");
        card.className =
          "bg-gray-50 border border-gray-200 rounded-2xl px-4 py-3 shadow-sm flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3";

        card.innerHTML = `
          <div class="space-y-1 text-sm">
            <h4 class="text-base sm:text-lg font-bold text-teal-700">
              ${d.jobRole || "Role"} @ ${d.companyName || ""}
            </h4>
            <p><span class="font-semibold">Package:</span> ${d.package || "—"} LPA</p>
            <p><span class="font-semibold">Branches:</span> ${branches || "—"}</p>
            <p><span class="font-semibold">Drive Date:</span> ${dateStr}</p>
            <p><span class="font-semibold">Applicants:</span> ${d.applicantCount || 0}</p>
          </div>
          <div class="flex gap-2 sm:self-center">
            <span class="inline-flex items-center rounded-full px-3 py-1 text-xs font-semibold
              ${d.isApproved ? "bg-green-100 text-green-700" : "bg-yellow-100 text-yellow-700"}">
              ${d.isApproved ? "Approved" : "Pending"}
            </span>
          </div>
        `;

        drivesContainer.appendChild(card);
      });

      if (statTotal) statTotal.textContent = String(drives.length);
      if (statApproved) statApproved.textContent = String(approved);
      if (statPending) statPending.textContent = String(pending);
      if (statApplicants) statApplicants.textContent = String(totalApplicants);
    })
    .catch((err) => {
      console.error(err);
      if (loadingText) {
        loadingText.textContent = "Error loading drives.";
        loadingText.classList.add("text-red-600");
      }
    });
}

// ---------- Company Create Quiz page ----------
function initCompanyCreateQuizPage() {
  const token = getCompanyToken();
  if (!token) {
    window.location.href = "company-login.html";
    return;
  }

  const backBtn = $("backFromCreateQuiz");
  if (backBtn) {
    backBtn.addEventListener("click", () => {
      window.location.href = "company-dashboard.html";
    });
  }

  const driveSelect = $("quizDriveSelect");
  const addQuestionBtn = $("addQuestionBtn");
  const questionsContainer = $("questionsContainer");
  const saveQuizBtn = $("saveQuizBtn");
  const msg = $("quizCreateMsg");

  // Load this company's drives for dropdown
  companySecureFetch(`${API_BASE}/api/company/my-drives`)
    .then((res) => res.json())
    .then((drives) => {
      if (!Array.isArray(drives) || !drives.length) {
        driveSelect.innerHTML = `<option value="">You have no drives. Create a drive first.</option>`;
        return;
      }
      driveSelect.innerHTML = `<option value="">-- Select a drive for this quiz --</option>`;
      drives.forEach((d) => {
        const dateStr = d.driveDate
          ? new Date(d.driveDate).toLocaleDateString()
          : "No date";
        const opt = document.createElement("option");
        opt.value = d._id;
        opt.textContent = `${d.jobRole || "Role"} @ ${d.companyName} (${dateStr})`;
        driveSelect.appendChild(opt);
      });
    })
    .catch((err) => {
      console.error(err);
      driveSelect.innerHTML = `<option value="">Error loading drives</option>`;
    });

  function createQuestionBlock(index) {
    const wrapper = document.createElement("div");
    wrapper.className = "border border-gray-200 rounded-2xl p-4";
    wrapper.dataset.index = index;

    wrapper.innerHTML = `
      <div class="flex justify-between items-center mb-2">
        <h4 class="font-semibold text-gray-900">Question ${index + 1}</h4>
        <button type="button" class="text-xs text-red-600 remove-question-btn">
          Remove
        </button>
      </div>

      <textarea
        class="q-text mt-1 w-full rounded-xl border border-gray-300 px-3 py-2 text-sm outline-none focus:ring-2 focus:ring-teal-500"
        rows="2"
        placeholder="Enter question text"
      ></textarea>

      <div class="mt-3 grid gap-2 sm:grid-cols-2">
        ${[0, 1, 2, 3]
          .map(
            (i) => `
          <div class="flex items-center gap-2">
            <input type="radio" name="correct-${index}" value="${i}" class="correct-radio" />
            <input
              type="text"
              class="opt-input flex-1 rounded-xl border border-gray-300 px-3 py-1.5 text-sm outline-none focus:ring-2 focus:ring-teal-500"
              placeholder="Option ${String.fromCharCode(65 + i)}"
            />
          </div>
        `,
          )
          .join("")}
      </div>
    `;

    return wrapper;
  }

  function renumberQuestions() {
    const blocks = questionsContainer.querySelectorAll("[data-index]");
    blocks.forEach((block, i) => {
      block.dataset.index = i;
      const title = block.querySelector("h4");
      if (title) title.textContent = `Question ${i + 1}`;
      // also rename radio groups
      block.querySelectorAll(".correct-radio").forEach((radio) => {
        radio.name = `correct-${i}`;
      });
    });
  }

  if (addQuestionBtn) {
    addQuestionBtn.addEventListener("click", () => {
      const index = questionsContainer.querySelectorAll("[data-index]").length;
      const block = createQuestionBlock(index);
      questionsContainer.appendChild(block);

      // remove handler
      block
        .querySelector(".remove-question-btn")
        .addEventListener("click", () => {
          block.remove();
          renumberQuestions();
        });
    });
  }

  if (saveQuizBtn) {
    saveQuizBtn.addEventListener("click", async () => {
      if (msg) {
        msg.classList.add("hidden");
        msg.classList.remove("text-red-600", "text-green-600");
      }

      const driveId = driveSelect.value;
      const title = $("quizTitle").value.trim() || "Online Quiz";
      const durationMinutes = parseInt($("quizDuration").value || "10", 10);

      const blocks = questionsContainer.querySelectorAll("[data-index]");
      if (!driveId) {
        if (msg) {
          msg.textContent = "Please select a drive.";
          msg.classList.remove("hidden");
          msg.classList.add("text-red-600");
        }
        return;
      }
      if (!blocks.length) {
        if (msg) {
          msg.textContent = "Add at least one question.";
          msg.classList.remove("hidden");
          msg.classList.add("text-red-600");
        }
        return;
      }

      const questions = [];
      blocks.forEach((block, idx) => {
        const text = block.querySelector(".q-text").value.trim();
        const optInputs = block.querySelectorAll(".opt-input");
        const radios = block.querySelectorAll(".correct-radio");

        const options = Array.from(optInputs).map((i) => i.value.trim());
        let correctIndex = -1;
        radios.forEach((r) => {
          if (r.checked) correctIndex = parseInt(r.value, 10);
        });

        if (!text || options.some((o) => !o) || correctIndex === -1) {
          return; // skip invalid
        }

        questions.push({ text, options, correctIndex });
      });

      if (!questions.length) {
        if (msg) {
          msg.textContent =
            "Please fill all question texts, options, and correct answer.";
          msg.classList.remove("hidden");
          msg.classList.add("text-red-600");
        }
        return;
      }

      try {
        const res = await companySecureFetch(
          `${API_BASE}/api/company/quizzes`,
          {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
              driveId,
              title,
              durationMinutes,
              questions,
            }),
          },
        );
        const data = await res.json();
        if (!res.ok) throw new Error(data.message || "Failed to save quiz");

        if (msg) {
          msg.textContent = "Quiz saved successfully!";
          msg.classList.remove("hidden");
          msg.classList.add("text-green-600");
        }

        setTimeout(() => {
          window.location.href = "company-dashboard.html";
        }, 1000);
      } catch (err) {
        console.error(err);
        if (msg) {
          msg.textContent = err.message || "Error saving quiz";
          msg.classList.remove("hidden");
          msg.classList.add("text-red-600");
        }
      }
    });
  }
}

// ---------- Company register page ----------
function initCompanyRegisterPage() {
  const form = $("companyRegisterForm");
  const successMsg = $("companySuccessMsg");
  const backBtn = $("backCompanyHome");

  if (backBtn) {
    backBtn.addEventListener("click", () => {
      window.location.href = "index.html";
    });
  }

  // full-screen skills editor
  const requiredSkillsInput = $("requiredSkills");
  const openSkillsEditorBtn = $("openSkillsEditor");
  const skillsOverlay = $("skillsOverlay");
  const skillsOverlayTextarea = $("skillsOverlayTextarea");
  const cancelSkillsOverlay = $("cancelSkillsOverlay");
  const saveSkillsOverlay = $("saveSkillsOverlay");

  function openSkillsOverlayFn() {
    if (!skillsOverlay || !skillsOverlayTextarea) return;
    skillsOverlay.classList.remove("hidden");
    skillsOverlayTextarea.value = requiredSkillsInput.value || "";
    skillsOverlayTextarea.focus();
  }
  function closeSkillsOverlay() {
    if (!skillsOverlay) return;
    skillsOverlay.classList.add("hidden");
  }

  if (requiredSkillsInput && openSkillsEditorBtn) {
    requiredSkillsInput.addEventListener("focus", openSkillsOverlayFn);
    openSkillsEditorBtn.addEventListener("click", openSkillsOverlayFn);
  }
  if (cancelSkillsOverlay) {
    cancelSkillsOverlay.addEventListener("click", closeSkillsOverlay);
  }
  if (saveSkillsOverlay) {
    saveSkillsOverlay.addEventListener("click", () => {
      if (requiredSkillsInput && skillsOverlayTextarea) {
        requiredSkillsInput.value = skillsOverlayTextarea.value;
      }
      closeSkillsOverlay();
    });
  }
  document.addEventListener("keydown", (e) => {
    if (e.key === "Escape") closeSkillsOverlay();
  });

  if (!form) return;

  form.addEventListener("submit", async (e) => {
    e.preventDefault();
    if (successMsg) {
      successMsg.classList.add("hidden");
      successMsg.classList.remove("text-red-600");
    }

    const selectedBranches = Array.from(
      document.querySelectorAll('input[name="eligibleBranches"]:checked'),
    ).map((cb) => cb.value);

    const formData = new FormData(form);
    const data = Object.fromEntries(formData.entries());
    data.eligibleBranches = selectedBranches;

    try {
      const res = await fetch(`${API_BASE}/api/companies`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(data),
      });
      const result = await res.json();
      if (!res.ok) throw new Error(result.message || "Failed to submit");

      if (successMsg) {
        successMsg.textContent = "✔ Company drive submitted successfully!";
        successMsg.classList.remove("hidden");
      }

      setTimeout(() => {
        form.reset();
        window.location.href = "company-login.html"; // back to login page
      }, 1200);
    } catch (err) {
      console.error(err);
      if (successMsg) {
        successMsg.textContent =
          err.message || "✖ Error submitting company form. Try again.";
        successMsg.classList.remove("hidden");
        successMsg.classList.add("text-red-600");
      }
    }
  });
}

// ---------- Quiz page (student takes quiz) ----------
function initQuizPage() {
  const backLink = $("backToDrives");
  if (backLink) {
    backLink.addEventListener("click", (e) => {
      e.preventDefault();
      window.location.href = "student-drives.html";
    });
  }

  const driveId = localStorage.getItem("pdms_selected_drive");
  const quizContent = $("quizContent");
  const loading = $("quizLoading");
  const actions = $("quizActions");
  const submitBtn = $("submitQuizBtn");
  const timerEl = $("quizTimer");
  const resultBox = $("quizResult");
  const resultText = $("quizResultText");
  const nameInput = $("studentQuizName");
  const emailInput = $("studentQuizEmail");
  const startBtn = $("startQuizBtn");

  // Hide questions & submit area until Start is clicked
  if (quizContent) quizContent.classList.add("hidden");
  if (actions) actions.classList.add("hidden");

  // Autofill name & email from login (if saved in localStorage)
  const storedName = localStorage.getItem("pdms_student_name");
  const storedEmail = localStorage.getItem("pdms_student_email");
  if (storedName) nameInput.value = storedName;
  if (storedEmail) emailInput.value = storedEmail;
  // keep them not editable
  if (nameInput) nameInput.readOnly = true;
  if (emailInput) emailInput.readOnly = true;

  if (!driveId) {
    if (loading) {
      loading.textContent =
        "No drive selected. Please go back and select a placement drive.";
      loading.classList.add("text-red-600");
    }
    if (startBtn) startBtn.disabled = true;
    return;
  }

  let quizData = null;
  let timeLeft = 0;
  let timerId = null;
  let quizStarted = false;

  function updateTimerDisplay() {
    if (!timerEl) return;
    const m = String(Math.floor(timeLeft / 60)).padStart(2, "0");
    const s = String(timeLeft % 60).padStart(2, "0");
    timerEl.textContent = `${m}:${s}`;
  }

  function startTimer(minutes) {
    timeLeft = minutes * 60;
    updateTimerDisplay();
    timerId = setInterval(() => {
      timeLeft--;
      if (timeLeft <= 0) {
        clearInterval(timerId);
        timeLeft = 0;
        updateTimerDisplay();
        handleSubmit(true); // auto-submit on timeout
      } else {
        updateTimerDisplay();
      }
    }, 1000);
  }

  function renderQuiz() {
    if (!quizData || !quizContent) return;
    quizContent.innerHTML = "";

    quizData.questions.forEach((q, idx) => {
      const card = document.createElement("div");
      card.className = "border border-gray-200 rounded-2xl p-4";

      card.innerHTML = `
        <p class="font-semibold text-gray-900 mb-2">
          Q${idx + 1}. ${q.text}
        </p>
        <div class="space-y-2">
          ${q.options
            .map(
              (opt, optIdx) => `
              <label class="flex items-center gap-2 text-sm text-gray-700">
                <input
                  type="radio"
                  name="q${idx}"
                  value="${optIdx}"
                  class="h-4 w-4 text-teal-600"
                />
                <span>${String.fromCharCode(65 + optIdx)}. ${opt}</span>
              </label>
            `,
            )
            .join("")}
        </div>
      `;

      quizContent.appendChild(card);
    });
  }

  function handleSubmit(auto = false) {
    if (!quizData) return;

    const total = quizData.questions.length;
    const answers = [];

    quizData.questions.forEach((q, idx) => {
      const checked = document.querySelector(`input[name="q${idx}"]:checked`);
      if (checked) {
        answers[idx] = parseInt(checked.value, 10);
      } else {
        answers[idx] = -1;
      }
    });

    // Calculate score on frontend
    let score = 0;
    quizData.questions.forEach((q, idx) => {
      if (answers[idx] === q.correctIndex) score++;
    });

    const name = nameInput.value.trim();
    const email = emailInput.value.trim();

    if (!auto && (!name || !email)) {
      alert("Please make sure your name and email are filled.");
      return;
    }

    clearInterval(timerId);
    if (actions) actions.classList.add("hidden");

    if (resultBox && resultText) {
      resultBox.classList.remove("hidden");
      resultText.textContent = `You scored ${score} out of ${total} questions.`;
    }

    // Save result to backend (no need to await)
    fetch(`${API_BASE}/api/public/quizzes/${quizData._id}/submit`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        answers,
        studentName: name || "Unknown",
        studentEmail: email || "",
        score,
      }),
    }).catch((err) => console.error("Error saving result:", err));
  }

  if (submitBtn) {
    submitBtn.addEventListener("click", () => handleSubmit(false));
  }

  // START QUIZ BUTTON: show questions + start timer
  if (startBtn) {
    startBtn.addEventListener("click", () => {
      if (!quizData) {
        alert("Quiz is still loading. Please wait a moment.");
        return;
      }
      if (quizStarted) return;
      quizStarted = true;

      // hide Start button, hide loading text
      startBtn.classList.add("hidden");
      if (loading) loading.classList.add("hidden");

      // show questions & submit bar
      if (quizContent) quizContent.classList.remove("hidden");
      if (actions) actions.classList.remove("hidden");

      renderQuiz();
      startTimer(quizData.durationMinutes || 10);
    });
  }

  // Load quiz from backend (BUT don't render or start timer yet)
  fetch(`${API_BASE}/api/public/quizzes/by-drive/${driveId}`)
    .then((res) => res.json())
    .then((data) => {
      if (!data || data.message === "No quiz found for this drive") {
        if (loading) {
          loading.textContent =
            "Quiz is not available for this drive yet. Please contact the placement cell.";
          loading.classList.add("text-red-600");
        }
        if (startBtn) startBtn.disabled = true;
        return;
      }
      quizData = data;
      if (loading) {
        loading.textContent = 'Click "Start Quiz" when you are ready.';
        loading.classList.remove("text-red-600");
      }
    })
    .catch((err) => {
      console.error(err);
      if (loading) {
        loading.textContent = "Error loading quiz. Please try again later.";
        loading.classList.add("text-red-600");
      }
      if (startBtn) startBtn.disabled = true;
    });
}

// =====================================================
// SIMPLE ROUTER – RUN CORRECT INIT ON EACH PAGE
// =====================================================
document.addEventListener("DOMContentLoaded", () => {
  console.log("PDMS main.js loaded");
  const path = window.location.pathname || "";
  console.log("Current path:", path);

  if (
    path.endsWith("index.html") ||
    path === "/" ||
    path.endsWith("/frontend/")
  ) {
    initHomePage();
  } else if (path.endsWith("student-register.html")) {
    initStudentRegisterPage();
  } else if (path.endsWith("student-drives.html")) {
    initPlacementDrivesPage();
  } else if (path.endsWith("company-register.html")) {
    initCompanyRegisterPage();
  } else if (path.endsWith("company-login.html")) {
    initCompanyLoginPage();
  } else if (path.endsWith("company-dashboard.html")) {
    initCompanyDashboardPage();
  } else if (path.endsWith("company-create-quiz.html")) {
    initCompanyCreateQuizPage(); // ✅ NEW ROUTE ADDED HERE
  } else if (path.endsWith("admin-login.html")) {
    initAdminLoginPage();
  } else if (path.endsWith("admin-panel.html")) {
    initAdminPanelPage();
  } else if (path.endsWith("quiz.html")) {
    initQuizPage();
  } else if (path.endsWith("student-login.html")) {
    initStudentLoginPage();
  }
});

/// ================== SEARCH + FILTER (Placement Drives page only) ==================
document.addEventListener("DOMContentLoaded", () => {
  const searchInput = document.getElementById("searchDrives");
  const filterAllBtn = document.getElementById("filterAll");
  const filterUpcomingBtn = document.getElementById("filterUpcoming");
  const filterClosedBtn = document.getElementById("filterClosed");
  const filterOngoingBtn = document.getElementById("filterOngoing");

  // If these elements don't exist, we are not on student-drives.html
  if (!searchInput || !filterAllBtn) return;

  // SEARCH FUNCTIONALITY
  searchInput.addEventListener("input", function () {
    const query = this.value.toLowerCase();

    document.querySelectorAll(".drive-card").forEach((card) => {
      const name = (card.dataset.name || "").toLowerCase();
      const role = (card.dataset.role || "").toLowerCase();

      card.style.display =
        name.includes(query) || role.includes(query) ? "block" : "none";
    });
  });

  // Helpers
  function isUpcoming(date) {
    return new Date(date) > new Date();
  }

  function isClosed(date) {
    return new Date(date) < new Date();
  }

  function isOngoing(date) {
    const today = new Date();
    const drive = new Date(date);
    return drive.toDateString() === today.toDateString();
  }

  function showAll() {
    document
      .querySelectorAll(".drive-card")
      .forEach((c) => (c.style.display = "block"));
  }

  function filterBy(condition) {
    document.querySelectorAll(".drive-card").forEach((c) => {
      c.style.display = condition(c) ? "block" : "none";
    });
  }

  // FILTER BUTTONS
  filterAllBtn.onclick = () => showAll();
  filterUpcomingBtn.onclick = () => filterBy((d) => isUpcoming(d.dataset.date));
  filterClosedBtn.onclick = () => filterBy((d) => isClosed(d.dataset.date));
  filterOngoingBtn.onclick = () => filterBy((d) => isOngoing(d.dataset.date));
});
