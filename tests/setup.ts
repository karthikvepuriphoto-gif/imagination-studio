import 'fake-indexeddb/auto';
// jsdom has no FontFaceSet; the app only needs load() and ready.
if (!(document as any).fonts) {
  (document as any).fonts = { load: async () => [], ready: Promise.resolve(), check: () => true };
}
// jsdom has no ResizeObserver or layout; the editor falls back to its default fit.
if (!(globalThis as any).ResizeObserver) {
  (globalThis as any).ResizeObserver = class {
    observe() {}
    unobserve() {}
    disconnect() {}
  };
}
