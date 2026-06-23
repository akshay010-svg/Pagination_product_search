/**
 * app.js — Main Entry Point & Orchestration
 *
 * Wires event listeners, coordinates API → State → UI data flow.
 * Loaded last so Config, API, State, and UI are all available.
 */

(function () {
  'use strict';

  var Config = window.App.Config;
  var API    = window.App.API;
  var State  = window.App.State;
  var UI     = window.App.UI;

  /* ====================================================================
     Initialisation
     ==================================================================== */

  async function init() {
    UI.cacheElements();
    setupEventListeners();

    await Promise.all([
      fetchStats(),
      fetchCategories(),
      loadPage(1)
    ]);
  }

  /* ====================================================================
     Event listeners
     ==================================================================== */

  function setupEventListeners() {
    UI.els.prevBtn.addEventListener('click', function () {
      if (State.currentPage > 1) loadPage(State.currentPage - 1);
    });

    UI.els.nextBtn.addEventListener('click', function () {
      if (State.hasMore) loadPage(State.currentPage + 1);
    });

    UI.els.addMockBtn.addEventListener('click', simulateBulkInsertion);
    UI.els.alertReloadBtn.addEventListener('click', resetToPageOne);
  }

  /* ====================================================================
     Data loaders
     ==================================================================== */

  /** Fetch aggregate stats and push the total into the header pill. */
  async function fetchStats() {
    try {
      var data = await API.getStats();
      if (data && typeof data.total === 'number') {
        UI.els.totalProductsCount.textContent = data.total.toLocaleString();
      }
    } catch (err) {
      console.error('Error fetching stats:', err);
    }
  }

  /** Fetch category list and re-render the sidebar. */
  async function fetchCategories() {
    try {
      var categories = await API.getCategories();
      UI.renderCategories(categories, filterByCategory);
    } catch (err) {
      console.error('Error fetching categories:', err);
    }
  }

  /**
   * Load a specific page of products (1-based index).
   * @param {number} pageIndex
   */
  async function loadPage(pageIndex) {
    State.currentPage = pageIndex;
    UI.renderSkeletons();

    // Disable nav during fetch
    UI.els.prevBtn.disabled = true;
    UI.els.nextBtn.disabled = true;
    UI.els.pageNumberDisplay.textContent = 'Page ' + State.currentPage;

    var cursor = State.cursors[pageIndex - 1] || '';

    try {
      var result = await API.getProducts({
        limit:    Config.ITEMS_PER_PAGE,
        category: State.currentCategory,
        cursor:   cursor
      });

      UI.renderProducts(result.data);

      State.nextCursor = result.nextCursor;
      State.hasMore    = result.hasMore;

      if (State.hasMore && State.nextCursor) {
        State.cacheCursor(pageIndex, State.nextCursor);
      }

      UI.updatePaginationControls(result.data.length);
    } catch (err) {
      console.error('Error fetching products:', err);
      UI.els.productsGrid.innerHTML =
        '<div class="empty-state">❌ Failed to load products. Please check server logs.</div>';
    }
  }

  /* ====================================================================
     Category filtering
     ==================================================================== */

  /** Switch active category, reset pagination, and reload page 1. */
  function filterByCategory(category) {
    State.currentCategory = category;

    UI.els.currentFilterBadge.textContent = category || 'All Categories';
    UI.els.productsHeading.textContent    = category || 'All Products';

    // Highlight active sidebar button
    document.querySelectorAll('.category-item').forEach(function (btn) {
      var btnCat = btn.getAttribute('data-category');
      btn.classList.toggle('active', (category === '' && !btnCat) || btnCat === category);
    });

    State.resetPagination();
    loadPage(1);
  }

  /* ====================================================================
     Simulation (bulk insert demo)
     ==================================================================== */

  /** Insert 50 mock products and show the stability alert banner. */
  async function simulateBulkInsertion() {
    UI.els.addMockBtn.disabled = true;
    UI.els.simulationStatus.textContent = 'Generating 50 products…';

    try {
      var res = await API.postBulk(50);

      if (res.ok) {
        State.simulateAddedCount += 50;
        UI.els.simulationStatus.textContent = '✅ Added 50 products!';

        await fetchStats();
        await fetchCategories();

        UI.showAlert(
          '⚡ Simulated adding 50 new products successfully! ' +
          'Your browsing flow is completely uninterrupted (no duplicate products or skips).'
        );
      } else {
        UI.els.simulationStatus.textContent = '❌ Failed to insert. Check console.';
      }
    } catch (err) {
      console.error('Error simulated bulk insertion:', err);
      UI.els.simulationStatus.textContent = '❌ Error. Check console.';
    } finally {
      setTimeout(function () {
        UI.els.addMockBtn.disabled = false;
        UI.els.simulationStatus.textContent = '';
      }, 3000);
    }
  }

  /** Hide the alert and jump back to page 1 to show newly inserted data. */
  function resetToPageOne() {
    UI.hideAlert();
    State.simulateAddedCount = 0;
    State.resetPagination();
    loadPage(1);
  }

  /* ====================================================================
     Boot
     ==================================================================== */

  window.addEventListener('DOMContentLoaded', init);

})();
