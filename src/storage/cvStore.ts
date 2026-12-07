import { normalizeCv } from '../model/cv'
import type { Cv } from '../model/types'

const temporaryCvs = new Map<string, Cv>()
const temporaryMeta = new Map<string, unknown>()
let unavailable = false

const database = new Promise<IDBDatabase | null>((resolve) => {
  if (!globalThis.indexedDB) {
    unavailable = true
    resolve(null)
    return
  }
  try {
    const request = indexedDB.open('vitae-libre', 1)
    request.onupgradeneeded = () => {
      request.result.createObjectStore('cvs', { keyPath: 'id' })
      request.result.createObjectStore('meta', { keyPath: 'key' })
    }
    request.onsuccess = () => {
      if (unavailable) request.result.close()
      else resolve(request.result)
    }
    request.onerror = () => {
      console.error('Stockage indisponible :', request.error)
      unavailable = true
      resolve(null)
    }
    request.onblocked = () => {
      console.error('Ouverture du stockage bloquée par un autre onglet.')
      unavailable = true
      resolve(null)
    }
  } catch (error) {
    console.error('Stockage indisponible :', error)
    unavailable = true
    resolve(null)
  }
})

export async function storageUnavailable(): Promise<boolean> {
  await database
  return unavailable
}

async function read(store: 'cvs' | 'meta', key?: string): Promise<unknown> {
  const db = await database
  if (!db) return key === undefined ? [...temporaryCvs.values()] : store === 'cvs' ? temporaryCvs.get(key) : { key, value: temporaryMeta.get(key) }
  return new Promise((resolve, reject) => {
    const transaction = db.transaction(store, 'readonly')
    const request = key === undefined ? transaction.objectStore(store).getAll() : transaction.objectStore(store).get(key)
    request.onsuccess = () => resolve(request.result)
    request.onerror = () => reject(request.error)
    transaction.onabort = () => reject(transaction.error)
  })
}

async function write(store: 'cvs' | 'meta', value: unknown, key?: string): Promise<void> {
  const db = await database
  if (!db) {
    if (store === 'cvs') {
      if (key !== undefined) temporaryCvs.delete(key)
      else {
        const cv = value as Cv
        temporaryCvs.set(cv.id, structuredClone(cv))
      }
    } else {
      const entry = value as { key: string; value: unknown }
      temporaryMeta.set(entry.key, structuredClone(entry.value))
    }
    return
  }
  return new Promise((resolve, reject) => {
    const transaction = db.transaction(store, 'readwrite')
    if (key !== undefined) transaction.objectStore(store).delete(key)
    else transaction.objectStore(store).put(value)
    transaction.oncomplete = () => resolve()
    transaction.onerror = () => reject(transaction.error)
    transaction.onabort = () => reject(transaction.error)
  })
}

function checked(value: unknown): Cv | null {
  if (value === undefined) return null
  const cv = normalizeCv(value)
  if (!cv) console.error('Un CV illisible a été ignoré.')
  return cv
}

let pendingWrites: Promise<void> = Promise.resolve()

function enqueue(operation: () => Promise<void>): Promise<void> {
  const result = pendingWrites.then(operation)
  pendingWrites = result.catch(() => {})
  return result
}

export async function listCvs(): Promise<Cv[]> {
  await pendingWrites
  const values = await read('cvs')
  if (!Array.isArray(values)) throw new Error('Liste des CV illisible.')
  return values.map(checked).filter((cv): cv is Cv => cv !== null)
    .sort((a, b) => Date.parse(b.updatedAt) - Date.parse(a.updatedAt))
}

export async function getCv(id: string): Promise<Cv | null> {
  await pendingWrites
  return checked(await read('cvs', id))
}

export async function saveCv(cv: Cv): Promise<void> {
  const snapshot = structuredClone(cv)
  await enqueue(() => write('cvs', snapshot))
}

export async function deleteCv(id: string): Promise<void> {
  await enqueue(() => write('cvs', null, id))
}

export async function getMeta(key: string): Promise<unknown> {
  const entry = await read('meta', key)
  return entry && typeof entry === 'object' && 'value' in entry ? entry.value : entry
}

export async function setMeta(key: string, value: unknown): Promise<void> {
  await enqueue(() => write('meta', { key, value }))
}
