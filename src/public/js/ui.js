/**
 * ui.js — DOM Rendering Functions
 *
 * Every function here reads from App.State and writes to the DOM.
 * No fetch calls — data arrives via arguments.
 */

window.App = window.App || {};

window.App.UI = {

  /* ====================================================================
     Cached DOM references (populated once by cacheElements)
     ==================================================================== */
  els: {},

  /** Grab and cache every interactive / dynamic element once. */
  cacheElements: function () {
    this.els = {
      totalProductsCount:  document.getElementById('total-products-count'),
      currentFilterBadge:  document.getElementById('current-filter-badge'),
      alertBanner:         document.getElementById('alert-banner'),
      alertMessageText:    document.getElementById('alert-message-text'),
      alertReloadBtn:      document.getElementById('alert-reload-btn'),
      addMockBtn:          document.getElementById('add-mock-btn'),
      simulationStatus:    document.getElementById('simulation-status'),
      categoriesList:      document.getElementById('categories-list'),
      productsHeading:     document.getElementById('products-heading'),
      pageIndicator:       document.getElementById('page-indicator'),
      productsGrid:        document.getElementById('products-grid'),
      prevBtn:             document.getElementById('prev-btn'),
      nextBtn:             document.getElementById('next-btn'),
      pageNumberDisplay:   document.getElementById('page-number-display')
    };
  },

  /* ====================================================================
     Products
     ==================================================================== */

  /** Show skeleton placeholder cards while data loads. */
  renderSkeletons: function () {
    var grid  = this.els.productsGrid;
    var limit = window.App.Config.ITEMS_PER_PAGE;
    grid.innerHTML = '';
    for (var i = 0; i < limit; i++) {
      var el = document.createElement('div');
      el.className = 'skeleton-card';
      grid.appendChild(el);
    }
  },

  /**
   * Render an array of product objects into the card grid.
   * @param {Array} products
   */
  renderProducts: function (products) {
    var grid = this.els.productsGrid;
    grid.innerHTML = '';

    if (products.length === 0) {
      grid.innerHTML = '<div class="empty-state">No products available in this category.</div>';
      return;
    }

    products.forEach(function (prod) {
      var card = document.createElement('article');
      card.className = 'product-card';
      card.style.animationDelay = (Math.random() * 0.15) + 's';

      card.innerHTML =
        '<div>' +
          '<div class="product-id">ID: #' + prod.id + '</div>' +
          '<div class="product-name">' + window.App.UI.escapeHTML(prod.name) + '</div>' +
        '</div>' +
        '<div>' +
          '<span class="product-category-badge">' + window.App.UI.escapeHTML(prod.category) + '</span>' +
          '<div class="product-footer">' +
            '<div class="price-container">' +
              '<span class="price-label">Price</span>' +
              '<span class="product-price">$' + parseFloat(prod.price).toFixed(2) + '</span>' +
            '</div>' +
            '<div class="date-container">' +
              '<div>Created</div>' +
              '<div style="font-weight:600;color:var(--text-secondary);">' + window.App.UI.formatDate(prod.created_at) + '</div>' +
            '</div>' +
          '</div>' +
        '</div>';

      grid.appendChild(card);
    });
  },

  /* ====================================================================
     Categories sidebar
     ==================================================================== */

  /**
   * Rebuild the category sidebar from API data.
   * @param {Array}    categories       - [{category, count}, …]
   * @param {Function} onCategoryClick  - Callback(categoryName)
   */
  renderCategories: function (categories, onCategoryClick) {
    var list = this.els.categoriesList;
    var state = window.App.State;

    // Clone the static "All Products" item, then rebuild the list
    var allItem = list.firstElementChild.cloneNode(true);
    var allBtn  = allItem.querySelector('.category-item');
    allBtn.classList.toggle('active', state.currentCategory === '');
    allBtn.addEventListener('click', function () { onCategoryClick(''); });

    var totalCount = categories.reduce(function (sum, c) { return sum + c.count; }, 0);
    allItem.querySelector('.category-count').textContent = totalCount.toLocaleString();

    list.innerHTML = '';
    list.appendChild(allItem);

    categories.forEach(function (cat) {
      var li          = document.createElement('li');
      var activeClass = state.currentCategory === cat.category ? ' active' : '';

      li.innerHTML =
        '<button class="category-item' + activeClass + '" data-category="' + cat.category + '" id="cat-' + cat.category.toLowerCase().replace(/\s+/g, '-') + '">' +
          '<span>' + cat.category + '</span>' +
          '<span class="category-count">' + cat.count.toLocaleString() + '</span>' +
        '</button>';

      li.querySelector('.category-item').addEventListener('click', function () {
        onCategoryClick(cat.category);
      });

      list.appendChild(li);
    });
  },

  /* ====================================================================
     Pagination controls
     ==================================================================== */

  /**
   * Synchronise pagination buttons and page indicator text with state.
   * @param {number} dataLength - Number of items returned for the current page.
   */
  updatePaginationControls: function (dataLength) {
    var state = window.App.State;
    var limit = window.App.Config.ITEMS_PER_PAGE;

    this.els.prevBtn.disabled         = state.currentPage === 1;
    this.els.nextBtn.disabled         = !state.hasMore;
    this.els.pageNumberDisplay.textContent = 'Page ' + state.currentPage;

    var start = (state.currentPage - 1) * limit + 1;
    var end   = start + dataLength - 1;
    this.els.pageIndicator.textContent =
      dataLength > 0
        ? 'Showing products ' + start.toLocaleString() + ' – ' + end.toLocaleString()
        : 'No products found';
  },

  /* ====================================================================
     Alert banner
     ==================================================================== */

  /**
   * Display the alert banner with a custom message.
   * @param {string} message
   */
  showAlert: function (message) {
    this.els.alertMessageText.textContent = message;
    this.els.alertBanner.style.display    = 'flex';
  },

  /** Hide the alert banner. */
  hideAlert: function () {
    this.els.alertBanner.style.display = 'none';
  },

  /* ====================================================================
     Utilities
     ==================================================================== */

  /**
   * Escape HTML special characters to prevent XSS.
   * @param {string} str
   * @returns {string}
   */
  escapeHTML: function (str) {
    var map = { '&': '&amp;', '<': '&lt;', '>': '&gt;', "'": '&#39;', '"': '&quot;' };
    return str.replace(/[&<>'"]/g, function (ch) { return map[ch] || ch; });
  },

  /**
   * Format an ISO date string into a concise, human-readable timestamp.
   * @param {string} isoString
   * @returns {string}
   */
  formatDate: function (isoString) {
    var d = new Date(isoString);
    return d.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' }) +
           ' ' + d.toLocaleDateString([], { month: 'short', day: 'numeric' });
  }
};
