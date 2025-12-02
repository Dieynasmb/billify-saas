// app.js – state central + dashboard + archives + init

(function () {
  const utils = window.BillifyUtils;

  let state = utils.loadData();

  function getState() {
    return state;
  }

  function setState(updater) {
    const prev = state;
    const next =
      typeof updater === "function" ? updater(prev) : { ...prev, ...updater };
    state = next;
    utils.saveData(state);
    refreshAll();
  }

  function renderDashboard() {
    const invoicesActive = state.invoices.filter((i) => !i.deleted).length;
    const quotesActive = state.quotes.filter((q) => !q.deleted).length;
    const archivesCount =
      state.invoices.filter((i) => i.deleted).length +
      state.quotes.filter((q) => q.deleted).length;

    document.getElementById("dashboardInvoicesCount").textContent =
      invoicesActive;
    document.getElementById("dashboardQuotesCount").textContent = quotesActive;
    document.getElementById("dashboardArchivesCount").textContent =
      archivesCount;
  }

  function renderArchives() {
    const tbody = document.getElementById("archivesTableBody");
    if (!tbody) return;

    const archivedInvoices = state.invoices.filter((i) => i.deleted);
    const archivedQuotes = state.quotes.filter((q) => q.deleted);

    const rows = [];

    archivedInvoices.forEach((inv) => {
      rows.push(`
        <tr>
          <td>Facture</td>
          <td>${inv.number}</td>
          <td>${inv.clientName || ""}</td>
          <td>${inv.date || ""}</td>
          <td>${renderStatusBadge(inv.status, "invoice")}</td>
          <td class="text-end">${utils.formatCurrency(inv.totalTTC || inv.total || 0)}</td>
          <td class="text-end">
            <button
              class="btn btn-link btn-sm text-decoration-none"
              onclick="BillifyApp.restoreFromArchive('invoice','${inv.id}')">
              Restaurer
            </button>
          </td>
        </tr>
      `);
    });

    archivedQuotes.forEach((q) => {
      rows.push(`
        <tr>
          <td>Devis</td>
          <td>${q.number}</td>
          <td>${q.clientName || ""}</td>
          <td>${q.date || ""}</td>
          <td>${renderStatusBadge(q.status, "quote")}</td>
          <td class="text-end">${utils.formatCurrency(q.totalTTC || q.total || 0)}</td>
          <td class="text-end">
            <button
              class="btn btn-link btn-sm text-decoration-none"
              onclick="BillifyApp.restoreFromArchive('quote','${q.id}')">
              Restaurer
            </button>
          </td>
        </tr>
      `);
    });

    tbody.innerHTML = rows.join("") || `
      <tr>
        <td colspan="7" class="text-center text-muted py-3">
          Aucune facture ou devis dans la corbeille.
        </td>
      </tr>
    `;
  }

  function renderStatusBadge(status, type) {
    const base = String(status || "").toLowerCase();
    let cls = "badge-status ";
    if (type === "invoice") {
      if (base === "brouillon") cls += "badge-status-brouillon";
      else if (base === "envoyée" || base === "envoyee")
        cls += "badge-status-envoyee";
      else if (base === "payée" || base === "payee")
        cls += "badge-status-payee";
      else if (base === "en retard") cls += "badge-status-en-retard";
    } else {
      if (base === "brouillon") cls += "badge-status-brouillon";
      else if (base === "envoyé" || base === "envoye")
        cls += "badge-status-envoye";
      else if (base === "accepté" || base === "accepte")
        cls += "badge-status-accepte";
      else if (base === "refusé" || base === "refuse")
        cls += "badge-status-refuse";
    }
    return `<span class="${cls}">${status}</span>`;
  }

  function restoreFromArchive(type, id) {
    if (type === "invoice") {
      window.BillifyInvoices.restore(id);
    } else {
      window.BillifyQuotes.restore(id);
    }
  }

  // --- COMPANY MODAL ---

  function openCompanyModal() {
    const modalEl = document.getElementById("companyModal");
    const modal = new bootstrap.Modal(modalEl);

    const c = state.company || {};
    document.getElementById("company-name").value = c.name || "";
    document.getElementById("company-address").value = c.address || "";
    document.getElementById("company-email").value = c.email || "";
    document.getElementById("company-phone").value = c.phone || "";
    document.getElementById("company-taxid").value = c.taxId || "";
    document.getElementById("company-default-discount").value =
      c.defaultDiscountRate ?? 0;

    modal.show();
  }

  function handleCompanySubmit(event) {
    event.preventDefault();
    const name = document.getElementById("company-name").value.trim();
    const address = document.getElementById("company-address").value.trim();
    const email = document.getElementById("company-email").value.trim();
    const phone = document.getElementById("company-phone").value.trim();
    const taxId = document.getElementById("company-taxid").value.trim();
    const defaultDiscountRate = parseFloat(
      document.getElementById("company-default-discount").value || "0"
    );

    setState((prev) => ({
      ...prev,
      company: {
        ...prev.company,
        name,
        address,
        email,
        phone,
        taxId,
        taxRate: 18,
        defaultDiscountRate:
          isNaN(defaultDiscountRate) || defaultDiscountRate < 0
            ? 0
            : defaultDiscountRate,
      },
    }));

    const modalEl = document.getElementById("companyModal");
    const modal = bootstrap.Modal.getInstance(modalEl);
    modal.hide();
  }

  function refreshAll() {
    renderDashboard();
    renderArchives();
    if (window.BillifyInvoices) window.BillifyInvoices.renderList();
    if (window.BillifyQuotes) window.BillifyQuotes.renderList();
  }

  function initEvents() {
    // New invoice / quote
    document
      .getElementById("btnNewInvoice")
      .addEventListener("click", function () {
        window.BillifyInvoices.openForm();
      });

    document
      .getElementById("btnNewQuote")
      .addEventListener("click", function () {
        window.BillifyQuotes.openForm();
      });

    // Forms
    document
      .getElementById("invoiceForm")
      .addEventListener("submit", window.BillifyInvoices.handleSubmit);

    document
      .getElementById("quoteForm")
      .addEventListener("submit", window.BillifyQuotes.handleSubmit);

    // Search & filters
    document
      .getElementById("invoiceSearch")
      .addEventListener("input", window.BillifyInvoices.renderList);
    document
      .getElementById("invoiceStatusFilter")
      .addEventListener("change", window.BillifyInvoices.renderList);

    document
      .getElementById("quoteSearch")
      .addEventListener("input", window.BillifyQuotes.renderList);
    document
      .getElementById("quoteStatusFilter")
      .addEventListener("change", window.BillifyQuotes.renderList);

    // Export JSON global
    document
      .getElementById("btnExportJson")
      .addEventListener("click", function () {
        utils.downloadJson("billify-export.json", state);
      });

    // Company settings
    document
      .getElementById("btnCompanySettings")
      .addEventListener("click", openCompanyModal);

    document
      .getElementById("companyForm")
      .addEventListener("submit", handleCompanySubmit);
  }

  function init() {
    window.BillifyRouter.init();
    initEvents();
    refreshAll();
  }

  document.addEventListener("DOMContentLoaded", init);

  window.BillifyApp = {
    getState,
    setState,
    refreshAll,
    renderDashboard,
    renderArchives,
    renderStatusBadge,
    restoreFromArchive,
  };
})();
