const dbRef = db.collection("remedies");
const remedyList = document.getElementById("remedyList");
const searchInput = document.getElementById("searchInput");
const searchBtn = document.getElementById("searchBtn");
const clearBtn = document.getElementById("clearBtn");

// ✅ Load only approved remedies
async function loadRemedies(queryText = "") {
  remedyList.innerHTML = "Loading...";
  try {
    // ✅ No need for orderBy — simpler and faster
    const snapshot = await dbRef.where("approved", "==", true).get();
    const docs = snapshot.docs.map((d) => ({ id: d.id, ...d.data() }));

    // Filter results based on search input
    let filtered = docs;
    if (queryText.trim() !== "") {
      const qLower = queryText.toLowerCase();
      filtered = docs.filter(
        (r) =>
          (r.title || "").toLowerCase().includes(qLower) ||
          (r.ingredients || "").toLowerCase().includes(qLower) ||
          (r.symptoms || []).some((s) => s.toLowerCase().includes(qLower))
      );
    }

    if (filtered.length === 0) {
      remedyList.innerHTML = "<p>No remedies found.</p>";
      return;
    }

    remedyList.innerHTML = "";
    filtered.forEach((r) => {
      const card = document.createElement("div");
      card.className = "card";
      card.innerHTML = `
        <h3>${escapeHtml(r.title)}</h3>
        <p><strong>Symptoms:</strong> ${(r.symptoms || []).join(", ")}</p>
        <p><strong>Ingredients:</strong> ${shorten(r.ingredients || "")}</p>
        <p><strong>Expected:</strong> ${r.expectedTime || "N/A"}</p>
        <p><button data-id="${r.id}" class="viewBtn">View details</button></p>
      `;
      remedyList.appendChild(card);
    });
  } catch (err) {
    console.error(err);
    remedyList.innerHTML = "<p>❌ Error loading remedies.</p>";
  }
}

function shorten(text, n = 80) {
  if (!text) return "";
  return text.length > n
    ? escapeHtml(text.slice(0, n)) + "..."
    : escapeHtml(text);
}

function escapeHtml(s) {
  return (s + "").replace(/[&<>"']/g, (c) =>
    ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c])
  );
}

// ✅ Detail popup
document.addEventListener("click", (e) => {
  if (e.target.classList.contains("viewBtn")) {
    const id = e.target.getAttribute("data-id");
    openDetail(id);
  }
});

async function openDetail(id) {
  const doc = await dbRef.doc(id).get();
  if (!doc.exists) return alert("Not found");
  const r = doc.data();

  const popup = window.open("", "_blank", "width=650,height=650");
  popup.document.write(`
    <html>
      <head>
        <title>${escapeHtml(r.title)} — Zenovate Remedy</title>
        <style>
          body {
            font-family: 'Times New Roman', serif;
            background-color: #f5f8f6;
            color: #222;
            margin: 0;
            padding: 30px;
            line-height: 1.6;
          }
          h2 {
            color: #007b5e;
            border-bottom: 2px solid #007b5e;
            padding-bottom: 6px;
          }
          .card {
            background: #ffffff;
            border-radius: 12px;
            box-shadow: 0 2px 10px rgba(0,0,0,0.1);
            padding: 20px;
          }
          strong {
            color: #005a43;
          }
          p {
            margin-bottom: 10px;
          }
          button {
            background-color: #007b5e;
            color: white;
            border: none;
            border-radius: 6px;
            padding: 8px 14px;
            cursor: pointer;
            margin-top: 15px;
          }
          button:hover {
            background-color: #005a43;
          }
        </style>
      </head>
      <body>
        <div class="card">
          <h2>${escapeHtml(r.title)}</h2>
          <p><strong>Symptoms:</strong> ${(r.symptoms || []).join(", ")}</p>
          <p><strong>Ingredients:</strong><br/>${escapeHtml(r.ingredients)}</p>
          <p><strong>Steps:</strong><br/>${escapeHtml(r.steps)}</p>
          <p><strong>Expected Time:</strong> ${escapeHtml(r.expectedTime || "N/A")}</p>
          <button onclick="window.close()">Close</button>
        </div>
      </body>
    </html>
  `);
  popup.document.close();
}

// ✅ Search and clear buttons
searchBtn.addEventListener("click", () => loadRemedies(searchInput.value));
clearBtn.addEventListener("click", () => {
  searchInput.value = "";
  loadRemedies();
});

// ✅ Initial load
loadRemedies();
