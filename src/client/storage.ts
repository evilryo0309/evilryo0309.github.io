/** Test Exclusion: a browser that blocks storage throws on every call here. */
type Store = 'localStorage' | 'sessionStorage'

export function saved(store: Store, key: string): string | null {
  try { return window[store].getItem(key) } catch { return null }
}

export function save(store: Store, key: string, value: string): boolean {
  try { window[store].setItem(key, value); return true } catch { return false }
}
