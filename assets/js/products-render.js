(function () {
  "use strict";

  var grid = document.querySelector("[data-products-grid]");
  var filterBar = document.querySelector("[data-products-filters]");
  if (!grid || !filterBar) return;

  var state = { category: "all", catalog: null };

  function isZh() {
    return document.documentElement.lang === "zh-CN";
  }

  function text(en, zh) {
    return isZh() && zh ? zh : en;
  }

  function normalizeDimension(value) {
    return String(value || "").replace(/\*/g, "×");
  }

  function localizeShelfLife(value) {
    if (!value) return "";
    if (!isZh()) return value;
    return String(value).replace(/months?/i, "个月");
  }

  function localizeCartons(value) {
    if (!value) return "";
    if (!isZh()) return value;
    return String(value).replace(/cartons?/i, "箱");
  }

  function specRow(labelEn, labelZh, value) {
    if (!value) return "";
    return "<tr><th>" + text(labelEn, labelZh) + "</th><td>" + value + "</td></tr>";
  }

  function packageHtml(pkg, index, total) {
    var format = text((pkg.format || "").toUpperCase(), pkg.format_zh || pkg.format);
    var tag = total > 1 && format ? '<span class="pkg-tag">' + format + "</span>" : "";
    return tag + '<table class="spec-table">' +
      specRow("Net Weight", "净重", normalizeDimension(pkg.net_weight)) +
      specRow("Specification", "装箱规格", normalizeDimension(pkg.spec)) +
      specRow("Carton Size", "箱规 (cm)", normalizeDimension(pkg.carton_size)) +
      specRow("1×40HQ", "40HQ 柜量", localizeCartons(normalizeDimension(pkg.qty_40hq))) +
      specRow("Shelf Life", "保质期", localizeShelfLife(pkg.shelf_life)) +
      "</table>";
  }

  function productHtml(product) {
    var packages = product.packages || [];
    var img = product.image || ("assets/img/products/p" + String(product.page || "").padStart(2, "0") + ".webp");
    return '<div class="product-card" data-cat="' + product.category + '">' +
      '<div class="thumb"><img src="' + img + '" alt="' + text(product.name_en, product.name_zh) + '" loading="lazy"></div>' +
      '<div class="body">' +
      "<h3>" + text(product.name_en, product.name_zh) + "</h3>" +
      packages.map(function (pkg, index) { return packageHtml(pkg, index, packages.length); }).join("") +
      "</div>" +
      "</div>";
  }

  function renderFilters() {
    var categories = state.catalog.categories || [];
    var buttons = [{ id: "all", en: "All Products", zh: "全部产品" }].concat(categories.filter(function (cat) {
      return cat.id !== "private-label";
    }));
    filterBar.innerHTML = buttons.map(function (cat) {
      var active = cat.id === state.category ? " class=\"on\"" : "";
      return '<button' + active + ' data-cat="' + cat.id + '">' + text(cat.en, cat.zh) + "</button>";
    }).join("");
  }

  function renderProducts() {
    var products = state.catalog.products || [];
    var visible = products.filter(function (product) {
      return state.category === "all" || product.category === state.category;
    });
    grid.innerHTML = visible.map(productHtml).join("");
  }

  function render() {
    if (!state.catalog) return;
    renderFilters();
    renderProducts();
  }

  filterBar.addEventListener("click", function (event) {
    var button = event.target.closest("button[data-cat]");
    if (!button) return;
    state.category = button.dataset.cat;
    render();
  });

  document.querySelectorAll(".lang-toggle span").forEach(function (button) {
    button.addEventListener("click", function () {
      window.setTimeout(render, 0);
    });
  });

  fetch("data/products.json")
    .then(function (response) {
      if (!response.ok) throw new Error("Could not load product catalog");
      return response.json();
    })
    .then(function (catalog) {
      state.catalog = catalog;
      render();
    })
    .catch(function (error) {
      console.warn(error.message);
    });
})();
