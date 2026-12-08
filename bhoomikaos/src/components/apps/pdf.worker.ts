/**
 * pdf.js worker entry: polyfills first, then the legacy (core-js) worker build,
 * so the worker runs on older iOS Safari and in-app WebViews too.
 * ES module imports evaluate in order, so the polyfills are in place before pdf.js runs.
 */
import "./pdfPolyfills";
import "pdfjs-dist/legacy/build/pdf.worker.min.mjs";
