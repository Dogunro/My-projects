(function () {
  "use strict";

  const storageKey = "techHomeProgress";

  function readProgress() {
    try {
      return JSON.parse(localStorage.getItem(storageKey)) || {
        enrolled: [],
        wishlist: [],
        courseProgress: {},
        examResults: []
      };
    } catch {
      return { enrolled: [], wishlist: [], courseProgress: {}, examResults: [] };
    }
  }

  function writeProgress(progress) {
    localStorage.setItem(storageKey, JSON.stringify(progress));
  }

  window.techHome = {
    readProgress,
    writeProgress,
    enroll(courseKey) {
      const progress = readProgress();
      if (!progress.enrolled.includes(courseKey)) progress.enrolled.push(courseKey);
      writeProgress(progress);
    },
    toggleWishlist(courseKey) {
      const progress = readProgress();
      const index = progress.wishlist.indexOf(courseKey);
      if (index >= 0) progress.wishlist.splice(index, 1);
      else progress.wishlist.push(courseKey);
      writeProgress(progress);
      return progress.wishlist.includes(courseKey);
    },
    saveExamResult(result) {
      const progress = readProgress();
      progress.examResults.push({
        ...result,
        completedAt: new Date().toISOString()
      });
      writeProgress(progress);
    },
    setCourseProgress(courseKey, value) {
      const progress = readProgress();
      progress.courseProgress[courseKey] = value;
      writeProgress(progress);
    }
  };

  document.querySelectorAll("[data-menu-toggle]").forEach((button) => {
    button.addEventListener("click", () => {
      document.querySelector(".sidebar")?.classList.toggle("menu-open");
    });

    document.querySelectorAll('[aria-label="Messages"]').forEach((button) => {
      button.addEventListener("click", () => {
        window.location.href = "workspace.html?section=chat";
      });
    });

    document.querySelectorAll('[aria-label="Notifications"]').forEach((button) => {
      button.addEventListener("click", () => {
        window.location.href = "workspace.html?section=notifications";
      });
    });

    document.querySelectorAll('[aria-label="Search"]').forEach((button) => {
      button.addEventListener("click", () => {
        window.location.href = "catalog.html";
      });
    });
  });

  document.querySelectorAll("[data-workspace]").forEach((link) => {
    link.addEventListener("click", (event) => {
      event.preventDefault();
      window.location.href = `workspace.html?section=${link.dataset.workspace}`;
    });
  });
})();
