'use client'

import React, { useState } from 'react'
import useSWR from 'swr'
import { Star, MapPin, MessageSquare, Send, AlertCircle } from 'lucide-react'
import { Button } from '@/components/ui/Button'
import { Input, Textarea } from '@/components/ui/Input'
import { Spinner } from '@/components/ui/Spinner'
import type { CommunityReview } from '@/types'
import { formatDisplayDate } from '@/lib/utils/date'

const fetcher = async (url: string) => {
  const res = await fetch(url)
  const json = await res.json()
  if (!res.ok || json.error) throw new Error(json.error || 'Failed to load reviews')
  return json.data as CommunityReview[]
}

export function CommunityReviews({ defaultPlaceName = '' }: { defaultPlaceName?: string }) {
  const { data: reviews = [], isLoading, mutate } = useSWR('/api/reviews', fetcher)

  const [placeName, setPlaceName] = useState(defaultPlaceName)
  const [rating, setRating] = useState(5)
  const [comment, setComment] = useState('')
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setError(null)
    setIsSubmitting(true)

    try {
      const res = await fetch('/api/reviews', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ placeName, rating, comment }),
      })
      const json = await res.json()
      if (!res.ok || json.error) {
        throw new Error(json.error || 'Could not post review.')
      }
      setComment('')
      if (!defaultPlaceName) setPlaceName('')
      await mutate()
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Failed to post review.')
    } finally {
      setIsSubmitting(false)
    }
  }

  return (
    <div className="bg-white rounded-xl border border-[#EAE5DA] shadow-luxury p-6 space-y-6">
      <div className="flex items-center gap-3">
        <div className="h-10 w-10 rounded-xl bg-[#14243A] text-[#C6A66B] flex items-center justify-center shrink-0">
          <MessageSquare className="h-5 w-5" />
        </div>
        <div>
          <h3 className="font-serif text-xl font-semibold text-[#14243A]">
            Community Place Reviews
          </h3>
          <p className="text-sm text-muted">
            Share your experience and read verified impressions from fellow travelers.
          </p>
        </div>
      </div>

      {error && (
        <div className="flex items-start gap-2.5 rounded-lg bg-red-50 border border-red-200 p-3 text-xs text-red-800">
          <AlertCircle className="h-4 w-4 shrink-0 mt-0.5" />
          <span>{error}</span>
        </div>
      )}

      <form onSubmit={handleSubmit} className="space-y-4 pb-6 border-b border-[#EAE5DA]">
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 items-end">
          <Input
            label="Place Visited"
            required
            placeholder="e.g. Kyoto Arashiyama Bamboo Grove"
            value={placeName}
            onChange={(e) => setPlaceName(e.target.value)}
            leftIcon={<MapPin className="h-4 w-4" />}
          />

          <div className="flex flex-col gap-1.5">
            <span className="text-xs font-semibold uppercase tracking-wider text-[#252A31]">
              Rating
            </span>
            <div className="flex items-center gap-1.5 h-10">
              {[1, 2, 3, 4, 5].map((star) => (
                <button
                  key={star}
                  type="button"
                  onClick={() => setRating(star)}
                  aria-label={`Rate ${star} stars`}
                  className="p-1 rounded-md hover:bg-[#F8F6F1] transition-colors"
                >
                  <Star
                    className={`h-5 w-5 ${
                      star <= rating
                        ? 'fill-[#C6A66B] text-[#C6A66B]'
                        : 'text-[#EAE5DA]'
                    }`}
                  />
                </button>
              ))}
            </div>
          </div>
        </div>

        <Textarea
          label="Your Review"
          required
          rows={3}
          placeholder="What stood out? Best time to visit, atmosphere, or tips for other travelers..."
          value={comment}
          onChange={(e) => setComment(e.target.value)}
        />

        <Button type="submit" variant="primary" isLoading={isSubmitting}>
          <Send className="h-4 w-4 text-[#C6A66B]" />
          <span>Post Community Review</span>
        </Button>
      </form>

      {isLoading ? (
        <div className="py-8 flex justify-center">
          <Spinner size="md" label="Loading community reviews..." />
        </div>
      ) : reviews.length === 0 ? (
        <p className="text-sm text-muted text-center py-4">
          No community reviews yet. Be the first to share a place you&apos;ve visited!
        </p>
      ) : (
        <div className="space-y-4">
          {reviews.map((rev) => (
            <div
              key={rev.id}
              className="rounded-xl border border-[#EAE5DA] bg-[#F8F6F1] p-4 space-y-2"
            >
              <div className="flex items-center justify-between gap-2">
                <div>
                  <h4 className="text-sm font-semibold text-[#14243A]">{rev.placeName}</h4>
                  <p className="text-sm text-muted">
                    by {rev.authorName} · {formatDisplayDate(rev.createdAt)}
                  </p>
                </div>
                <div className="flex items-center gap-0.5">
                  {Array.from({ length: 5 }).map((_, i) => (
                    <Star
                      key={i}
                      className={`h-3.5 w-3.5 ${
                        i < rev.rating ? 'fill-[#C6A66B] text-[#C6A66B]' : 'text-[#EAE5DA]'
                      }`}
                    />
                  ))}
                </div>
              </div>
              <p className="text-sm text-[#252A31] leading-relaxed">{rev.comment}</p>
            </div>
          ))}
        </div>
      )}
    </div>
  )
}
