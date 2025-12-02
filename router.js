// router.js – navigation simple entre les vues

(function () {
  function showView(view) {
    const sections = document.querySelectorAll("[data-view-section]");
    sections.forEach((sec) => {
      if (sec.id === `view-${view}`) {
        sec.classList.remove("d-none");
      } else {
        sec.classList.add("d-none");
      }
    });

    const links = document.querySelectorAll(".js-view-link");
    links.forEach((link) => {
      if (link.dataset.view === view) {
        link.classList.add("active");
      } else {
        link.classList.remove("active");
      }
    });
  }

  function navigate(view, updateHash = true) {
    if (!view) view = "dashboard";
    if (updateHash) {
      window.location.hash = view;
    }
    showView(view);
  }

  function init() {
    document.querySelectorAll(".js-view-link").forEach((link) => {
      link.addEventListener("click", (e) => {
        e.preventDefault();
        const view = link.dataset.view;
        navigate(view);
      });
    });

    window.addEventListener("hashchange", () => {
      const hash = window.location.hash.replace("#", "") || "dashboard";
      showView(hash);
    });

    const initial = window.location.hash.replace("#", "") || "dashboard";
    showView(initial);
  }

  window.BillifyRouter = {
    init,
    navigate,
  };
})();
