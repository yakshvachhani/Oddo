import { describe, it, expect } from 'vitest'
import {
  validateImageUpload,
  detectImageMimeFromBytes,
  buildStorageObjectPath,
  extractStoragePathFromPublicUrl,
  MAX_UPLOAD_SIZE_BYTES,
  STORAGE_BUCKETS,
} from '@/lib/storage/upload'

// Minimal valid 12-byte magic-byte headers
const PNG_BYTES = new Uint8Array([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 0, 0, 0, 0])
const JPEG_BYTES = new Uint8Array([0xff, 0xd8, 0xff, 0xe0, 0, 0x10, 0x4a, 0x46, 0x49, 0x46, 0, 1])
const WEBP_BYTES = new Uint8Array([0x52, 0x49, 0x46, 0x46, 0, 0, 0, 0, 0x57, 0x45, 0x42, 0x50])
const FAKE_BYTES = new Uint8Array([0x3c, 0x73, 0x63, 0x72, 0x69, 0x70, 0x74, 0x3e, 0, 0, 0, 0])

describe('storage upload validation', () => {
  it('detects PNG, JPEG, and WebP magic bytes accurately', () => {
    expect(detectImageMimeFromBytes(PNG_BYTES)).toBe('image/png')
    expect(detectImageMimeFromBytes(JPEG_BYTES)).toBe('image/jpeg')
    expect(detectImageMimeFromBytes(WEBP_BYTES)).toBe('image/webp')
    expect(detectImageMimeFromBytes(FAKE_BYTES)).toBeNull()
  })

  it('accepts valid image uploads and rejects spoofed or oversized files', () => {
    expect(validateImageUpload('image/png', 1024, PNG_BYTES)).toEqual({
      ok: true,
      mimeType: 'image/png',
      extension: 'png',
    })

    const spoofed = validateImageUpload('image/png', 1024, FAKE_BYTES)
    expect(spoofed.ok).toBe(false)

    const oversized = validateImageUpload('image/jpeg', MAX_UPLOAD_SIZE_BYTES + 1, JPEG_BYTES)
    expect(oversized.ok).toBe(false)

    const svg = validateImageUpload('image/svg+xml', 100, FAKE_BYTES)
    expect(svg.ok).toBe(false)
  })

  it('builds safe object paths and extracts existing paths from public URLs', () => {
    const path = buildStorageObjectPath('user/../123', 'png')
    expect(path.startsWith('user123/')).toBe(true)
    expect(path.endsWith('.png')).toBe(true)
    expect(path).not.toContain('..')

    const url = 'https://abc.supabase.co/storage/v1/object/public/avatars/u1/123.png?v=1'
    expect(extractStoragePathFromPublicUrl(url, STORAGE_BUCKETS.AVATARS)).toBe('u1/123.png')
    expect(extractStoragePathFromPublicUrl('https://images.unsplash.com/foo.jpg', STORAGE_BUCKETS.AVATARS)).toBeNull()
  })
})
