import '@m3e/web/theme';
import '@m3e/web/shape';
import '@m3e/web/app-bar';
import '@m3e/web/card';
import '@m3e/web/dialog';
import '@m3e/web/button';
import '@m3e/web/icon-button';
import '@m3e/web/chips';
import '@m3e/web/nav-bar';
import '@m3e/web/form-field';
import './lynx-widget.js';

(function () {
  "use strict";

  var root = document.documentElement;

  function saveTheme(theme) {
    try {
      sessionStorage.setItem("theme", theme);
    } catch (error) {}
  }

  function currentTheme() {
    return root.getAttribute("data-theme") === "dark" ? "dark" : "light";
  }

  function applyTheme(theme, persist) {
    document.querySelector('m3e-theme').scheme = theme;
    root.setAttribute("data-theme", theme);
    var themeColor = document.querySelector('meta[name="theme-color"]');
    if (themeColor) {
      themeColor.setAttribute("content", getComputedStyle(root).getPropertyValue("--md-sys-color-surface").trim());
    }
    if (persist) saveTheme(theme);
    document.querySelectorAll("[data-theme-toggle]").forEach(function (button) {
      var icon = button.querySelector("[data-theme-icon]");
      var nextIsDark = theme !== "dark";
      button.setAttribute(
        "aria-label",
        nextIsDark ? "Включить тёмную тему" : "Включить светлую тему"
      );
      if (icon) icon.textContent = nextIsDark ? "dark_mode" : "light_mode";
    });
  }

  if (!root.getAttribute("data-theme")) {
    root.setAttribute(
      "data-theme",
      window.matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light"
    );
  }
  applyTheme(currentTheme(), false);

  const logo = document.querySelector('.app-bar .brand-logo');
  const brand = logo.closest('.brand');
  const mark = document.createElement('span');
  mark.className = 'brand-mark';
  const backdrop = document.createElement('m3e-shape');
  backdrop.name = '12-sided-cookie';
  backdrop.setAttribute('aria-hidden', 'true');
  logo.replaceWith(mark);
  mark.append(backdrop, logo);

  // Each M3E silhouette gains three or four lobes while active.
  const expandedShapes = {
    '4-sided-cookie': '7-sided-cookie',
    gem: '9-sided-cookie',
    flower: '12-sided-cookie',
    '12-sided-cookie': 'soft-boom'
  };

  function bindShapeMotion(target, link = target) {
    const shape = target.querySelector('m3e-shape');
    const original = shape.name;
    const expanded = expandedShapes[original];
    if (!expanded) return;
    function syncShape() {
      const active = target.matches(':hover') || link.matches(':focus-visible');
      shape.name = active ? expanded : original;
      shape.toggleAttribute('data-expanded', active);
    }
    target.addEventListener('pointerenter', syncShape);
    target.addEventListener('pointerleave', syncShape);
    link.addEventListener('focus', syncShape);
    link.addEventListener('blur', syncShape);
  }

  bindShapeMotion(mark, brand);
  document.querySelectorAll('.hero__badge, .quick-link').forEach(link => bindShapeMotion(link));

  document.querySelectorAll("[data-theme-toggle]").forEach(function (button) {
    button.addEventListener("click", function () {
      applyTheme(currentTheme() === "dark" ? "light" : "dark", true);
    });
  });

  var navToggle = document.querySelector(".nav-toggle");
  var nav = document.getElementById("sections");

  function closeNav() {
    navToggle.setAttribute("aria-expanded", "false");
  }

  navToggle.addEventListener("click", function () {
    var expanded = navToggle.getAttribute("aria-expanded") === "true";
    navToggle.setAttribute("aria-expanded", String(!expanded));
  });
  function dismissOutside(event) {
    if (!nav.contains(event.target) && !navToggle.contains(event.target)) closeNav();
  }
  document.addEventListener("click", dismissOutside);
  document.addEventListener("focusin", dismissOutside);
  document.addEventListener("keydown", function (event) {
    if (event.key === "Escape" && navToggle.getAttribute("aria-expanded") === "true") {
      closeNav();
      navToggle.focus();
    }
  });
  window.matchMedia("(min-width: 900px)").addEventListener("change", closeNav);
  window.addEventListener("pagehide", closeNav);

  function openDialog(dialog, trigger) {
    dialog.addEventListener("closed", () => trigger.focus(), { once: true });
    dialog.show();
  }

  document.querySelectorAll("[data-dialog-open]").forEach(function (trigger) {
    trigger.addEventListener("click", function (event) {
      event.preventDefault();
      var dialog = document.getElementById(trigger.getAttribute("data-dialog-open"));
      openDialog(dialog, trigger);
    });
  });

  document.querySelectorAll("[data-dialog-close]").forEach(function (trigger) {
    trigger.addEventListener("click", function (event) {
      event.preventDefault();
      trigger.closest("m3e-dialog").hide();
    });
  });

  document.querySelectorAll("form[data-subject]").forEach(function (form) {
    form.addEventListener("submit", function (event) {
      event.preventDefault();
      var fields = new FormData(form);
      var body = [fields.get("message"), "", fields.get("name"), fields.get("email")].join("\r\n");
      window.location.href = form.action + "?subject=" + encodeURIComponent(form.dataset.subject) +
        "&body=" + encodeURIComponent(body);
    });
  });

  function setupFilter(options) {
    var input = document.querySelector(options.input);
    var chipGroup = document.querySelector(options.chips);
    var list = document.querySelector(options.list);
    var status = document.querySelector(options.status);
    var empty = document.querySelector(options.empty);
    if (!list) return;

    var items = Array.prototype.slice.call(list.querySelectorAll(options.item));
    var activeChip = chipGroup ? chipGroup.querySelector("[selected]") : null;
    var activeFilter = activeChip ? activeChip.dataset.filter : "all";
    var total = items.length;

    function matchesFilter(item) {
      if (activeFilter === "all") return true;
      if (options.filterAttribute === "data-year") {
        return item.getAttribute("data-year") === activeFilter;
      }
      return item.getAttribute("data-category") === activeFilter;
    }

    function matchesSearch(item) {
      if (!input) return true;
      var query = input.value.trim().toLowerCase();
      if (!query) return true;
      return (item.textContent || "").toLowerCase().indexOf(query) !== -1;
    }

    function update() {
      var shown = 0;
      items.forEach(function (item) {
        var visible = matchesFilter(item) && matchesSearch(item);
        item.hidden = !visible;
        if (visible) shown += 1;
      });
      if (status) {
        status.textContent = options.statusTemplate
          ? options.statusTemplate(shown, total)
          : "Показано " + shown + " из " + total;
      }
      if (empty) empty.hidden = shown !== 0;
    }

    if (chipGroup) {
      chipGroup.addEventListener("change", function () {
        var chip = Array.from(chipGroup.children).find(item => item.selected) || chipGroup.firstElementChild;
        chip.selected = true;
        activeFilter = chip.dataset.filter;
        update();
      });
    }

    if (input) {
      input.addEventListener("input", update);
    }

    update();
    return update;
  }

  setupFilter({
    input: "#news-search",
    chips: "#news-filters",
    list: "#news-list",
    status: "#news-status",
    empty: "#news-empty",
    item: ".news-item",
    filterAttribute: "data-category",
    statusTemplate: function (shown, total) {
      return "Показано " + shown + " из " + total + " новостей";
    }
  });

  setupFilter({
    input: null,
    chips: "#gallery-filters",
    list: "#gallery-grid",
    status: "#gallery-status",
    empty: "#gallery-empty",
    item: ".gallery-item",
    filterAttribute: "data-category",
    statusTemplate: function (shown, total) {
      return "Фотографий: " + shown + " из " + total;
    }
  });

  var planSearch = document.getElementById("plan-search");
  if (planSearch) {
    var table = document.querySelector(".spec-table");
    var planRows = Array.from(table.tBodies[0].rows);
    var planStatus = document.getElementById("plan-status");
    function updatePlan() {
      var query = planSearch.value.trim().toLowerCase();
      var totals = [0, 0, 0];
      var count = 0;
      planRows.forEach(function (row) {
        row.hidden = !row.cells[0].textContent.toLowerCase().includes(query);
        if (row.hidden) return;
        count++;
        totals.forEach(function (sum, i) {
          totals[i] = sum + (Number(row.cells[i + 2].textContent) || 0);
        });
      });
      table.querySelectorAll(".total").forEach(function (cell, i) {
        cell.textContent = totals[i];
      });
      table.parentElement.hidden = count === 0;
      planStatus.textContent = count ? "Специальностей: " + count + " из " + planRows.length +
        " · Мест: " + totals[0] + ", из них бюджетных: " + totals[1] :
        "Специальность не найдена. Проверьте код или введите часть названия.";
    }
    planSearch.addEventListener("input", updatePlan);
    updatePlan();
  }

  var lightbox = document.getElementById("lightbox");
  var lightboxImage = document.getElementById("lightbox-image");
  var lightboxCaption = document.getElementById("lightbox-caption");

  if (lightbox) {
    var photos, position;
    lightboxImage.addEventListener('animationend', () => lightboxImage.classList.remove('changing'));
    function showPhoto(index, direction = 0) {
      position = (index + photos.length) % photos.length;
      var item = photos[position];
      var image = item.querySelector("img");
      lightboxImage.src = image.currentSrc || image.src;
      lightboxImage.alt = image.alt || "";
      lightboxImage.style.setProperty('--slide-from', (direction * 20) + 'px');
      lightboxImage.classList.toggle('changing', direction !== 0);
      lightboxImage.getAnimations().forEach(animation => {
        if (animation.animationName === 'photo-in') animation.currentTime = 0;
      });
      lightboxCaption.textContent = (position + 1) + " из " + photos.length + " · " +
        (item.dataset.caption || image.alt);
    }
    lightbox.querySelectorAll("[data-move]").forEach(function (button) {
      button.addEventListener("click", function () {
        const direction = Number(button.dataset.move);
        showPhoto(position + direction, direction);
      });
    });
    document.addEventListener("keydown", function (event) {
      if (!lightbox.open || photos.length < 2 || event.altKey || event.ctrlKey || event.metaKey) return;
      if (event.key === "ArrowLeft") showPhoto(position - 1, -1);
      if (event.key === "ArrowRight") showPhoto(position + 1, 1);
    });
    document.querySelectorAll(".gallery-item").forEach(function (item) {
      item.addEventListener("click", function () {
        photos = Array.from(document.querySelectorAll(".gallery-item:not([hidden])"));
        lightbox.querySelectorAll("[data-move]").forEach(function (button) {
          button.hidden = photos.length < 2;
        });
        showPhoto(photos.indexOf(item));
        openDialog(lightbox, item);
      });
    });
  }

})();
