function createMemoryStorage(): Storage {
  const store = new Map<string, string>();

  return {
    get length() {
      return store.size;
    },
    clear() {
      store.clear();
    },
    getItem(key: string) {
      return store.get(key) ?? null;
    },
    key(index: number) {
      return Array.from(store.keys())[index] ?? null;
    },
    removeItem(key: string) {
      store.delete(key);
    },
    setItem(key: string, value: string) {
      store.set(key, value);
    },
  };
}

const storage = createMemoryStorage();

if (typeof window !== 'undefined' && !window.localStorage) {
  Object.defineProperty(window, 'localStorage', {
    configurable: true,
    value: storage,
  });
}

if (!globalThis.localStorage) {
  Object.defineProperty(globalThis, 'localStorage', {
    configurable: true,
    value: typeof window !== 'undefined' ? window.localStorage : storage,
  });
}

// jsdom never loads images, so `new Image()` would wait forever for onload.
// Behave like a browser given a valid picture: report a load on the next tick.
// (`<img>` elements are unaffected; tests fire their load/error events.)
if (typeof window !== 'undefined') {
  class LoadingImage extends window.Image {
    set src(value: string) {
      this.setAttribute('src', value);
      Object.defineProperty(this, 'naturalWidth', { configurable: true, value: 1 });
      setTimeout(() => this.onload?.(new Event('load')), 0);
    }
    get src() {
      return this.getAttribute('src') ?? '';
    }
  }
  Object.defineProperty(window, 'Image', { configurable: true, writable: true, value: LoadingImage });
  Object.defineProperty(globalThis, 'Image', { configurable: true, writable: true, value: LoadingImage });
}
