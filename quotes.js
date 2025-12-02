(function () {
  const utils = window.BillifyUtils;
  const TAX_RATE = 18;

  function getState() {
    return BillifyApp.getState();
  }

  function setState(updater) {
    BillifyApp.setState(updater);
  }

  function createItemRow(item) {
    const row = document.createElement("div");
    row.className = "row g-1 align-items-end quote-item-row mb-1";

    row.innerHTML = `
      <div class="col-6">
        <input type="text" class="form-control form-control-sm quote-item-description" placeholder="Désignation" value="${item?.description || ""}" required />
      </div>
      <div class="col-2">
        <input type="number" class="form-control form-control-sm quote-item-qty" min="0" step="1" value="${item?.quantity ?? 1}" />
      </div>
      <div class="col-3">
        <input type="number" class="form-control form-control-sm quote-item-unit-price" min="0" step="0.01" value="${item?.unitPrice ?? 0}" />
      </div>
      <div class="col-1 text-end">
        <button type="button" class="btn btn-link btn-sm text-danger quote-item-remove">&times;</button>
      </div>
    `;

    row
      .querySelector(".quote-item-qty")
      .addEventListener("input", recalcTotals);
    row
      .querySelector(".quote-item-unit-price")
      .addEventListener("input", recalcTotals);
    row
      .querySelector(".quote-item-remove")
      .addEventListener("click", () => {
        row.remove();
        recalcTotals();
      });

    return row;
  }

  function recalcTotals() {
    const container = document.getElementById("quote-items-container");
    if (!container) return;

    let subtotal = 0;
    container.querySelectorAll(".quote-item-row").forEach((row) => {
      const qty = parseFloat(
        row.querySelector(".quote-item-qty").value || "0"
      );
      const unit = parseFloat(
        row.querySelector(".quote-item-unit-price").value || "0"
      );
      if (!isNaN(qty) && !isNaN(unit)) subtotal += qty * unit;
    });

    const discountRate = parseFloat(
      document.getElementById("quote-discount-rate").value || "0"
    );
    const d = isNaN(discountRate) || discountRate < 0 ? 0 : discountRate;

    const discountAmount = subtotal * (d / 100);
    const base = subtotal - discountAmount;
    const taxAmount = base * (TAX_RATE / 100);
    const total = base + taxAmount;

    document.getElementById("quote-subtotal-display").textContent =
      utils.formatCurrency(subtotal);
    document.getElementById("quote-tax-display").textContent =
      utils.formatCurrency(taxAmount);
    document.getElementById("quote-total-display").textContent =
      utils.formatCurrency(total);
  }

  function openForm(id) {
    const modalEl = document.getElementById("quoteModal");
    const modal = new bootstrap.Modal(modalEl);

    const title = document.getElementById("quoteModalLabel");
    const idInput = document.getElementById("quote-id");
    const clientInput = document.getElementById("quote-client");
    const numberInput = document.getElementById("quote-number");
    const dateInput = document.getElementById("quote-date");
    const validInput = document.getElementById("quote-valid-until");
    const statusSelect = document.getElementById("quote-status");
    const discountInput = document.getElementById("quote-discount-rate");
    const notesInput = document.getElementById("quote-notes");
    const itemsContainer = document.getElementById("quote-items-container");

    itemsContainer.innerHTML = "";

    if (id) {
      const q = getState().quotes.find((q) => q.id === id);
      if (!q) return;
      title.textContent = "Modifier le devis";
      idInput.value = q.id;
      clientInput.value = q.client || "";
      numberInput.value = q.number || "";
      dateInput.value = q.date || "";
      validInput.value = q.validUntil || "";
      statusSelect.value = q.status || "Brouillon";
      discountInput.value = q.discountRate ?? 0;
      notesInput.value = q.notes || "";
      (q.items || []).forEach((it) => itemsContainer.appendChild(createItemRow(it)));
    } else {
      title.textContent = "Nouveau devis";
      idInput.value = "";
      clientInput.value = "";
      numberInput.value = "";
      dateInput.valueAsDate = new Date();
      validInput.value = "";
      statusSelect.value = "Brouillon";
      discountInput.value = 0;
      notesInput.value = "";
      itemsContainer.appendChild(createItemRow());
    }

    discountInput.addEventListener("input", recalcTotals);
    recalcTotals();
    modal.show();
  }

  function handleSubmit(e) {
    e.preventDefault();

    const id = document.getElementById("quote-id").value || null;
    const client = document.getElementById("quote-client").value.trim();
    const number = document.getElementById("quote-number").value.trim();
    const date = document.getElementById("quote-date").value;
    const validUntil = document.getElementById("quote-valid-until").value;
    const status = document.getElementById("quote-status").value;
    const discountRate = parseFloat(
      document.getElementById("quote-discount-rate").value || "0"
    );
    const notes = document.getElementById("quote-notes").value.trim();

    if (!client || !number) return;

    const container = document.getElementById("quote-items-container");
    const items = [];
    let subtotal = 0;

    container.querySelectorAll(".quote-item-row").forEach((row) => {
      const description = row
        .querySelector(".quote-item-description")
        .value.trim();
      const qty = parseFloat(
        row.querySelector(".quote-item-qty").value || "0"
      );
      const unit = parseFloat(
        row.querySelector(".quote-item-unit-price").value || "0"
      );
      if (!description || isNaN(qty) || isNaN(unit)) return;
      if (qty <= 0 && unit <= 0) return;
      subtotal += qty * unit;
      items.push({ description, quantity: qty, unitPrice: unit });
    });

    const d = isNaN(discountRate) || discountRate < 0 ? 0 : discountRate;
    const discountAmount = subtotal * (d / 100);
    const base = subtotal - discountAmount;
    const taxAmount = base * (TAX_RATE / 100);
    const total = base + taxAmount;

    setState((prev) => {
      const quotes = [...prev.quotes];
      if (id) {
        const idx = quotes.findIndex((q) => q.id === id);
        if (idx !== -1) {
          quotes[idx] = {
            ...quotes[idx],
            client,
            number,
            date,
            validUntil,
            status,
            items,
            subtotal,
            discountRate: d,
            discountAmount,
            taxAmount,
            totalTTC: total,
            notes,
          };
        }
      } else {
        quotes.push({
          id: utils.generateId(),
          type: "quote",
          client,
          number,
          date,
          validUntil,
          status,
          items,
          subtotal,
          discountRate: d,
          discountAmount,
          taxAmount,
          totalTTC: total,
          notes,
          deleted: false,
        });
      }
      return { ...prev, quotes };
    });

    bootstrap.Modal.getInstance(document.getElementById("quoteModal")).hide();
  }

  function softDelete(id) {
    setState((prev) => ({
      ...prev,
      quotes: prev.quotes.map((q) =>
        q.id === id ? { ...q, deleted: true } : q
      ),
    }));
  }

  function restore(id) {
    setState((prev) => ({
      ...prev,
      quotes: prev.quotes.map((q) =>
        q.id === id ? { ...q, deleted: false } : q
      ),
    }));
  }

  function renderList() {
    const tbody = document.getElementById("quotesTableBody");
    const search =
      (document.getElementById("quoteSearch").value || "").toLowerCase();
    const filter = document.getElementById("quoteStatusFilter").value || "";

    const list = getState()
      .quotes.filter((q) => !q.deleted)
      .filter((q) => {
        const mSearch =
          !search ||
          q.number.toLowerCase().includes(search) ||
          q.client.toLowerCase().includes(search);
        const mStatus = !filter || q.status === filter;
        return mSearch && mStatus;
      });

    if (!list.length) {
      tbody.innerHTML =
        '<tr><td colspan="7" class="text-center text-muted py-3">Aucun devis.</td></tr>';
      return;
    }

    tbody.innerHTML = list
      .map(
        (q) => `
      <tr>
        <td>${q.number}</td>
        <td>${q.client}</td>
        <td>${q.date || ""}</td>
        <td>${q.validUntil || ""}</td>
        <td>${BillifyApp.renderStatusBadge(q.status, "quote")}</td>
        <td class="text-end">${utils.formatCurrency(q.totalTTC || 0)}</td>
        <td class="text-end">
          <button class="btn btn-link btn-sm" onclick="BillifyQuotes.openForm('${q.id}')">Éditer</button>
          <button class="btn btn-link btn-sm" onclick="BillifyQuotes.generatePDF('${q.id}')">PDF</button>
          <button class="btn btn-link btn-sm text-danger" onclick="BillifyQuotes.softDelete('${q.id}')">Supprimer</button>
        </td>
      </tr>
    `
      )
      .join("");
  }

  // PDF devis
  function generatePDF(id) {
    const { jsPDF } = window.jspdf;
    const q = getState().quotes.find((q) => q.id === id);
    if (!q) return;

    const doc = new jsPDF({ unit: "pt", format: "a4" });
    const pageWidth = doc.internal.pageSize.getWidth();

    let y = 40;
    doc.setFont("Helvetica", "bold");
    doc.setFontSize(20);
    doc.text("DEVIS", 40, y);
    y += 30;

    doc.setFontSize(10);
    doc.setFont("Helvetica", "normal");
    doc.text(`Client : ${q.client}`, 40, y);
    y += 14;
    doc.text(`N° devis : ${q.number}`, 40, y);
    y += 14;
    doc.text(`Date : ${q.date || ""}`, 40, y);
    y += 14;
    doc.text(`Valide jusqu'au : ${q.validUntil || ""}`, 40, y);

    doc.text(`Statut : ${q.status}`, pageWidth - 160, 80);

    const body = q.items.map((it) => [
      it.description,
      String(it.quantity),
      it.unitPrice.toLocaleString() + " FCFA",
      (it.quantity * it.unitPrice).toLocaleString() + " FCFA",
    ]);

    doc.autoTable({
      startY: y + 20,
      head: [["Désignation", "Qté", "PU", "Total"]],
      body,
      theme: "grid",
      headStyles: { fillColor: [29, 78, 216] },
    });

    let fy = doc.lastAutoTable.finalY + 20;

    doc.setFont("Helvetica", "bold");
    doc.text(
      "Sous-total : " + q.subtotal.toLocaleString() + " FCFA",
      pageWidth - 220,
      fy
    );
    fy += 16;
    doc.text(
      "Remise (" +
        q.discountRate +
        "%) : -" +
        q.discountAmount.toLocaleString() +
        " FCFA",
      pageWidth - 220,
      fy
    );
    fy += 16;
    doc.text(
      "TVA (18%) : " + q.taxAmount.toLocaleString() + " FCFA",
      pageWidth - 220,
      fy
    );
    fy += 16;
    doc.setFontSize(14);
    doc.text(
      "TOTAL TTC : " + q.totalTTC.toLocaleString() + " FCFA",
      pageWidth - 220,
      fy
    );

    if (q.notes) {
      fy += 30;
      doc.setFontSize(10);
      doc.setFont("Helvetica", "bold");
      doc.text("Notes :", 40, fy);
      doc.setFont("Helvetica", "normal");
      doc.text(q.notes, 40, fy + 14);
    }

    doc.save("Devis_" + q.number + ".pdf");
  }

  window.BillifyQuotes = {
    openForm,
    handleSubmit,
    renderList,
    softDelete,
    restore,
    generatePDF,
  };

  document.addEventListener("DOMContentLoaded", () => {
    document
      .getElementById("quote-add-item")
      .addEventListener("click", () => {
        const container = document.getElementById("quote-items-container");
        container.appendChild(createItemRow());
        recalcTotals();
      });
  });
})();
