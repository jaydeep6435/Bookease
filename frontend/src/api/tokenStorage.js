const TOKEN_KEY = 'bookease.accessToken'
let memoryToken = null

function getSessionStorage() {
  return typeof window === 'undefined' ? null : window.sessionStorage
}

export function getAccessToken() {
  const storage = getSessionStorage()
  return storage ? storage.getItem(TOKEN_KEY) : memoryToken
}

export function setAccessToken(token) {
  const storage = getSessionStorage()

  if (storage) {
    storage.setItem(TOKEN_KEY, token)
    return
  }

  memoryToken = token
}

export function clearAccessToken() {
  const storage = getSessionStorage()

  if (storage) {
    storage.removeItem(TOKEN_KEY)
  }

  memoryToken = null
}
