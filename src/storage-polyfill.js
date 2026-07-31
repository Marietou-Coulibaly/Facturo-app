// Polyfill pour window.storage (API type Claude Artifacts → localStorage)
if (!window.storage) {
  window.storage = {
    async get(key) {
      const value = localStorage.getItem(`facturo:${key}`);
      return value != null ? { value } : null;
    },
    async set(key, value) {
      localStorage.setItem(`facturo:${key}`, value);
    },
  };
}
