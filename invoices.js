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
    row.className = "row g-1 align-items-end invoice-item-row mb-1";

    row.innerHTML = `
      <div class="col-6">
        <input type="text" class="form-control form-control-sm invoice-item-description" placeholder="Désignation" value="${item?.description || ""}" required />
      </div>
      <div class="col-2">
        <input type="number" class="form-control form-control-sm invoice-item-qty" min="0" step="1" value="${item?.quantity ?? 1}" />
      </div>
      <div class="col-3">
        <input type="number" class="form-control form-control-sm invoice-item-unit-price" min="0" step="0.01" value="${item?.unitPrice ?? 0}" />
      </div>
      <div class="col-1 text-end">
        <button type="button" class="btn btn-link btn-sm text-danger invoice-item-remove">&times;</button>
      </div>
    `;

    row
      .querySelector(".invoice-item-qty")
      .addEventListener("input", recalcTotals);
    row
      .querySelector(".invoice-item-unit-price")
      .addEventListener("input", recalcTotals);
    row
      .querySelector(".invoice-item-remove")
      .addEventListener("click", () => {
        row.remove();
        recalcTotals();
      });

    return row;
  }

  function recalcTotals() {
    const container = document.getElementById("invoice-items-container");
    if (!container) return;

    let subtotal = 0;
    container.querySelectorAll(".invoice-item-row").forEach((row) => {
      const qty = parseFloat(
        row.querySelector(".invoice-item-qty").value || "0"
      );
      const unit = parseFloat(
        row.querySelector(".invoice-item-unit-price").value || "0"
      );
      if (!isNaN(qty) && !isNaN(unit)) subtotal += qty * unit;
    });

    const discountRate = parseFloat(
      document.getElementById("invoice-discount-rate").value || "0"
    );
    const d = isNaN(discountRate) || discountRate < 0 ? 0 : discountRate;

    const discountAmount = subtotal * (d / 100);
    const base = subtotal - discountAmount;
    const taxAmount = base * (TAX_RATE / 100);
    const total = base + taxAmount;

    document.getElementById("invoice-subtotal-display").textContent =
      utils.formatCurrency(subtotal);
    document.getElementById("invoice-tax-display").textContent =
      utils.formatCurrency(taxAmount);
    document.getElementById("invoice-total-display").textContent =
      utils.formatCurrency(total);
  }

  function openForm(id) {
    const modalEl = document.getElementById("invoiceModal");
    const modal = new bootstrap.Modal(modalEl);

    const title = document.getElementById("invoiceModalLabel");
    const idInput = document.getElementById("invoice-id");
    const clientInput = document.getElementById("invoice-client");
    const numberInput = document.getElementById("invoice-number");
    const dateInput = document.getElementById("invoice-date");
    const dueInput = document.getElementById("invoice-due-date");
    const statusSelect = document.getElementById("invoice-status");
    const discountInput = document.getElementById("invoice-discount-rate");
    const notesInput = document.getElementById("invoice-notes");
    const itemsContainer = document.getElementById("invoice-items-container");

    itemsContainer.innerHTML = "";

    if (id) {
      const inv = getState().invoices.find((i) => i.id === id);
      if (!inv) return;
      title.textContent = "Modifier la facture";
      idInput.value = inv.id;
      clientInput.value = inv.client || "";
      numberInput.value = inv.number || "";
      dateInput.value = inv.date || "";
      dueInput.value = inv.dueDate || "";
      statusSelect.value = inv.status || "Brouillon";
      discountInput.value = inv.discountRate ?? 0;
      notesInput.value = inv.notes || "";
      (inv.items || []).forEach((it) => itemsContainer.appendChild(createItemRow(it)));
    } else {
      title.textContent = "Nouvelle facture";
      idInput.value = "";
      clientInput.value = "";
      numberInput.value = "";
      dateInput.valueAsDate = new Date();
      dueInput.value = "";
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

    const id = document.getElementById("invoice-id").value || null;
    const client = document.getElementById("invoice-client").value.trim();
    const number = document.getElementById("invoice-number").value.trim();
    const date = document.getElementById("invoice-date").value;
    const dueDate = document.getElementById("invoice-due-date").value;
    const status = document.getElementById("invoice-status").value;
    const discountRate = parseFloat(
      document.getElementById("invoice-discount-rate").value || "0"
    );
    const notes = document.getElementById("invoice-notes").value.trim();

    if (!client || !number) return;

    const container = document.getElementById("invoice-items-container");
    const items = [];
    let subtotal = 0;

    container.querySelectorAll(".invoice-item-row").forEach((row) => {
      const description = row
        .querySelector(".invoice-item-description")
        .value.trim();
      const qty = parseFloat(
        row.querySelector(".invoice-item-qty").value || "0"
      );
      const unit = parseFloat(
        row.querySelector(".invoice-item-unit-price").value || "0"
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
      const invoices = [...prev.invoices];
      if (id) {
        const idx = invoices.findIndex((i) => i.id === id);
        if (idx !== -1) {
          invoices[idx] = {
            ...invoices[idx],
            client,
            number,
            date,
            dueDate,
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
        invoices.push({
          id: utils.generateId(),
          type: "invoice",
          client,
          number,
          date,
          dueDate,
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
      return { ...prev, invoices };
    });

    bootstrap.Modal.getInstance(document.getElementById("invoiceModal")).hide();
  }

  function softDelete(id) {
    setState((prev) => ({
      ...prev,
      invoices: prev.invoices.map((i) =>
        i.id === id ? { ...i, deleted: true } : i
      ),
    }));
  }

  function restore(id) {
    setState((prev) => ({
      ...prev,
      invoices: prev.invoices.map((i) =>
        i.id === id ? { ...i, deleted: false } : i
      ),
    }));
  }

  function renderList() {
    const tbody = document.getElementById("invoicesTableBody");
    const search =
      (document.getElementById("invoiceSearch").value || "").toLowerCase();
    const filter = document.getElementById("invoiceStatusFilter").value || "";

    const list = getState()
      .invoices.filter((i) => !i.deleted)
      .filter((i) => {
        const mSearch =
          !search ||
          i.number.toLowerCase().includes(search) ||
          i.client.toLowerCase().includes(search);
        const mStatus = !filter || i.status === filter;
        return mSearch && mStatus;
      });

    if (!list.length) {
      tbody.innerHTML =
        '<tr><td colspan="7" class="text-center text-muted py-3">Aucune facture.</td></tr>';
      return;
    }

    tbody.innerHTML = list
      .map(
        (inv) => `
      <tr>
        <td>${inv.number}</td>
        <td>${inv.client}</td>
        <td>${inv.date || ""}</td>
        <td>${inv.dueDate || ""}</td>
        <td>${BillifyApp.renderStatusBadge(inv.status, "invoice")}</td>
        <td class="text-end">${utils.formatCurrency(inv.totalTTC || 0)}</td>
        <td class="text-end">
          <button class="btn btn-link btn-sm" onclick="BillifyInvoices.openForm('${inv.id}')">Éditer</button>
          <button class="btn btn-link btn-sm" onclick="BillifyInvoices.generatePDF('${inv.id}')">PDF</button>
          <button class="btn btn-link btn-sm text-danger" onclick="BillifyInvoices.softDelete('${inv.id}')">Supprimer</button>
        </td>
      </tr>
    `
      )
      .join("");
  }

  // --- PDF ---
  function generatePDF(id) {
    const { jsPDF } = window.jspdf;
    const inv = getState().invoices.find((i) => i.id === id);
    if (!inv) return;

    const doc = new jsPDF({ unit: "pt", format: "a4" });
    const pageWidth = doc.internal.pageSize.getWidth();

    let y = 40;
    doc.setFont("Helvetica", "bold");
    doc.setFontSize(20);
    doc.text("FACTURE", 40, y);
    y += 30;

    doc.setFontSize(10);
    doc.setFont("Helvetica", "normal");
    doc.text(`Client : ${inv.client}`, 40, y);
    y += 14;
    doc.text(`N° facture : ${inv.number}`, 40, y);
    y += 14;
    doc.text(`Date : ${inv.date || ""}`, 40, y);
    y += 14;
    doc.text(`Échéance : ${inv.dueDate || ""}`, 40, y);

    doc.text(`Statut : ${inv.status}`, pageWidth - 160, 80);

    const body = inv.items.map((it) => [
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
      "Sous-total : " + inv.subtotal.toLocaleString() + " FCFA",
      pageWidth - 220,
      fy
    );
    fy += 16;
    doc.text(
      "Remise (" +
        inv.discountRate +
        "%) : -" +
        inv.discountAmount.toLocaleString() +
        " FCFA",
      pageWidth - 220,
      fy
    );
    fy += 16;
    doc.text(
      "TVA (18%) : " + inv.taxAmount.toLocaleString() + " FCFA",
      pageWidth - 220,
      fy
    );
    fy += 16;
    doc.setFontSize(14);
    doc.text(
      "TOTAL TTC : " + inv.totalTTC.toLocaleString() + " FCFA",
      pageWidth - 220,
      fy
    );

    if (inv.notes) {
      fy += 30;
      doc.setFontSize(10);
      doc.setFont("Helvetica", "bold");
      doc.text("Notes :", 40, fy);
      doc.setFont("Helvetica", "normal");
      doc.text(inv.notes, 40, fy + 14);
    }

    doc.save("Facture_" + inv.number + ".pdf");
  }

  window.BillifyInvoices = {
    openForm,
    handleSubmit,
    renderList,
    softDelete,
    restore,
    generatePDF,
  };

  // bouton "ajouter ligne" après définition des fonctions
  document.addEventListener("DOMContentLoaded", () => {
    document
      .getElementById("invoice-add-item")
      .addEventListener("click", () => {
        const container = document.getElementById("invoice-items-container");
        container.appendChild(createItemRow());
        recalcTotals();
      });
  });
})();
