// In-memory session cache: avoids repeated DB queries while navigating in-app,
// while automatically resetting on browser refresh (F5) so direct DB edits/deletes reflect immediately.
const memoryCache = new Map();

export function getCached(key) {
  return memoryCache.has(key) ? memoryCache.get(key) : null;
}

export function setCached(key, data) {
  memoryCache.set(key, data);
}

export function invalidateCache(key) {
  memoryCache.delete(key);
}

export function clearAllCache() {
  memoryCache.clear();
}
