/**
 * state.js — Application State
 *
 * Single source of truth for runtime state.
 * Mutations go through helper functions for traceability.
 */

window.App = window.App || {};

window.App.State = {

  /* ---- Pagination ---- */
  currentCategory:    '',
  cursors:            [null],   // Index → page cursor (page 1 cursor is null)
  currentPage:        1,
  nextCursor:         null,
  hasMore:            false,

  /* ---- Simulation ---- */
  simulateAddedCount: 0,

  /* ---- Helpers ---- */

  /** Reset cursor stack and page pointer (e.g. on category change). */
  resetPagination: function () {
    this.cursors     = [null];
    this.currentPage = 1;
    this.nextCursor  = null;
    this.hasMore     = false;
  },

  /** Persist a cursor for a given page index so we can navigate back. */
  cacheCursor: function (pageIndex, cursor) {
    this.cursors[pageIndex] = cursor;
  }
};
