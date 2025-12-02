// utils.js – helpers & LocalStorage

(function () {
  const STORAGE_KEY = "billify-storage-v2"; // nouvelle version

  const defaultData = {
    invoices: [],
    quotes: [],
    company: {
      name: "",
      address: "",
      email: "",
      phone: "",
      taxId: "",
      taxRate: 18,
      defaultDiscountRate: 0,
    },
  };

  function loadData() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) {
        return { ...defaultData };
      }
      const parsed = JSON.parse(raw);
      return {
        invoices: Array.isArray(parsed.invoices) ? parsed.invoices : [],
        quotes: Array.isArray(parsed.quotes) ? parsed.quotes : [],
        company: parsed.company || { ...defaultData.company },
      };
    } catch (e) {
      console.error("Erreur de lecture storage:", e);
      return { ...defaultData };
    }
  }

  function saveData(data) {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
    } catch (e) {
      console.error("Erreur de sauvegarde storage:", e);
    }
  }

  function generateId() {
    return (
      Date.now().toString(36) + Math.random().toString(36).substring(2, 8)
    );
  }

  function formatCurrency(value) {
    const num = Number(value || 0);
    return num.toLocaleString("fr-FR", {
      style: "currency",
      currency: "XOF",
    });
  }

  function downloadJson(filename, data) {
    const blob = new Blob([JSON.stringify(data, null, 2)], {
      type: "application/json",
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);
  }

  window.BillifyUtils = {
    STORAGE_KEY,
    loadData,
    saveData,
    generateId,
    formatCurrency,
  downloadJson,
  };
})();
