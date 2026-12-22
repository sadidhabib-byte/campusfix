// Photos from a phone camera are often 3–12 MB. Before upload, each one is redrawn as a JPEG no larger than
// MAX_SIDE pixels on its longest side (about 200–400 KB), so reports upload quickly over school Wi-Fi and any photo
// format the browser can open (JPG, PNG, WebP, and HEIC on iPhone) is accepted. Browsers apply the camera's
// rotation (EXIF orientation) when drawing, so portrait photos stay upright.

const MAX_SIDE = 1600
const QUALITY = 0.8
const MAX_INPUT_BYTES = 30 * 1024 * 1024

function loadImage(url) {
  return new Promise((resolve, reject) => {
    const img = new Image()
    img.onload = () => resolve(img)
    img.onerror = reject
    img.src = url
  })
}

const readAsDataUrl = (file) =>
  new Promise((resolve, reject) => {
    const reader = new FileReader()
    reader.onload = () => resolve(reader.result)
    reader.onerror = reject
    reader.readAsDataURL(file)
  })

// Opens the photo through a blob: URL (fast, low memory); if the browser or a security policy refuses that,
// through a data: URL instead
async function openPhoto(file, url) {
  try {
    return await loadImage(url)
  } catch {
    return loadImage(await readAsDataUrl(file))
  }
}

// Returns a data URL (data:image/jpeg;base64,...) ready to send to the API
export async function preparePhoto(file) {
  // Some phones leave the type empty for camera photos; the browser decoding it is the real check
  if (file.type && !file.type.startsWith('image/')) throw new Error('Only photos can be attached.')
  if (file.size > MAX_INPUT_BYTES) throw new Error('That photo is too large (over 30 MB).')
  const url = URL.createObjectURL(file)
  try {
    const img = await openPhoto(file, url).catch(() => {
      throw new Error('This photo could not be opened. Try taking it again, or choose a JPG or PNG.')
    })
    const scale = Math.min(1, MAX_SIDE / Math.max(img.naturalWidth, img.naturalHeight))
    const canvas = document.createElement('canvas')
    canvas.width = Math.round(img.naturalWidth * scale)
    canvas.height = Math.round(img.naturalHeight * scale)
    const ctx = canvas.getContext('2d')
    ctx.fillStyle = '#fff' // transparent PNGs get a white background instead of black
    ctx.fillRect(0, 0, canvas.width, canvas.height)
    ctx.drawImage(img, 0, 0, canvas.width, canvas.height)
    return canvas.toDataURL('image/jpeg', QUALITY)
  } finally {
    URL.revokeObjectURL(url)
  }
}

// Phones and tablets get a "Take photo" button that opens the camera; computers only choose files
export const hasCamera = () => typeof window !== 'undefined' && window.matchMedia?.('(pointer: coarse)').matches
