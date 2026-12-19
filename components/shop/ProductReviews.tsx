'use client'

import Link from 'next/link'
import { useEffect, useMemo, useState, type FormEvent } from 'react'
import { Star } from 'lucide-react'
import toast from 'react-hot-toast'
import { createClient } from '@/lib/supabase'
import { isAuthSessionMissing } from '@/lib/auth-errors'

interface ProductReview {
  id: string
  user_id: string
  reviewer_name: string
  rating: number
  comment: string | null
  created_at: string
}

export default function ProductReviews({ productId }: { productId: string }) {
  const [reviews, setReviews] = useState<ProductReview[]>([])
  const [userId, setUserId] = useState<string | null>(null)
  const [userName, setUserName] = useState('Pelanggan')
  const [selectedRating, setSelectedRating] = useState(0)
  const [comment, setComment] = useState('')
  const [loading, setLoading] = useState(true)
  const [submitting, setSubmitting] = useState(false)
  const [loadError, setLoadError] = useState(false)
  const supabase = useMemo(() => createClient(), [])

  useEffect(() => {
    let active = true

    const loadReviews = async () => {
      setLoading(true)
      const [{ data, error }, { data: userData, error: userError }] = await Promise.all([
        supabase
          .from('product_reviews')
          .select('id, user_id, reviewer_name, rating, comment, created_at')
          .eq('product_id', productId)
          .order('created_at', { ascending: false }),
        supabase.auth.getUser(),
      ])

      if (error) {
        console.error('Gagal memuat ulasan produk:', error.message)
        if (active) {
          setLoadError(true)
          setLoading(false)
        }
        return
      }

      if (userError && !isAuthSessionMissing(userError)) {
        console.error('Gagal memeriksa sesi untuk ulasan:', userError.message)
      }
      if (!active) return

      const currentUser = userData.user
      setUserId(currentUser?.id || null)
      setUserName(
        typeof currentUser?.user_metadata?.full_name === 'string'
          ? currentUser.user_metadata.full_name
          : 'Pelanggan',
      )
      setReviews((data || []) as ProductReview[])
      setLoadError(false)
      setLoading(false)
    }

    void loadReviews()
    return () => { active = false }
  }, [productId, supabase])

  const averageRating = reviews.length
    ? reviews.reduce((sum, review) => sum + review.rating, 0) / reviews.length
    : 0
  const hasReviewed = reviews.some((review) => review.user_id === userId && userId !== null)

  const submitReview = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    if (!userId) {
      toast.error('Masuk terlebih dahulu untuk memberi rating.')
      return
    }
    if (selectedRating < 1 || selectedRating > 5) {
      toast.error('Pilih rating bintang terlebih dahulu.')
      return
    }

    setSubmitting(true)
    const { data, error } = await supabase
      .from('product_reviews')
      .insert({
        product_id: productId,
        user_id: userId,
        reviewer_name: userName,
        rating: selectedRating,
        comment: comment.trim() || null,
      })
      .select('id, user_id, reviewer_name, rating, comment, created_at')
      .single()

    if (error) {
      console.error('Gagal mengirim ulasan produk:', error.message)
      toast.error(error.code === '23505' ? 'Kamu sudah memberi rating untuk produk ini.' : 'Ulasan belum dapat dikirim. Coba lagi.')
      setSubmitting(false)
      return
    }

    setReviews((current) => [data as ProductReview, ...current])
    setSelectedRating(0)
    setComment('')
    setSubmitting(false)
    toast.success('Terima kasih atas rating dan ulasanmu.')
  }

  return (
    <section className="shop-product-reviews" aria-labelledby="shop-reviews-title">
      <div className="shop-reviews-heading">
        <div>
          <p>YOUR EXPERIENCE</p>
          <h2 id="shop-reviews-title">Rating &amp; ulasan</h2>
        </div>
        {!loadError && (
          <div className="shop-rating-summary" aria-label={`${averageRating.toFixed(1)} dari 5, ${reviews.length} ulasan`}>
            <strong>{averageRating.toFixed(1)}</strong>
            <span className="shop-review-stars" aria-hidden="true">
              {Array.from({ length: 5 }, (_, index) => (
                <Star key={index} size={15} fill={index < Math.round(averageRating) ? 'currentColor' : 'none'} />
              ))}
            </span>
            <small>{reviews.length} ulasan</small>
          </div>
        )}
      </div>

      {loadError ? (
        <p role="alert" className="shop-review-error">
          Ulasan belum dapat dimuat. Pastikan tabel <code>product_reviews</code> sudah dibuat di Supabase.
        </p>
      ) : loading ? (
        <p className="shop-review-empty">Memuat ulasan...</p>
      ) : (
        <>
          {!hasReviewed && (
            <div className="shop-review-form-card">
              {userId ? (
                <form onSubmit={submitReview}>
                  <label className="shop-review-form-label">Beri rating untuk produk ini</label>
                  <div className="shop-rating-picker" role="group" aria-label="Pilih rating">
                    {[1, 2, 3, 4, 5].map((rating) => (
                      <button
                        key={rating}
                        type="button"
                        aria-label={`${rating} bintang`}
                        aria-pressed={selectedRating === rating}
                        onClick={() => setSelectedRating(rating)}
                      >
                        <Star size={23} fill={rating <= selectedRating ? 'currentColor' : 'none'} />
                      </button>
                    ))}
                  </div>
                  <label className="shop-review-comment-label" htmlFor={`review-comment-${productId}`}>Ceritakan pengalamanmu (opsional)</label>
                  <textarea
                    id={`review-comment-${productId}`}
                    maxLength={1000}
                    rows={3}
                    value={comment}
                    onChange={(event) => setComment(event.target.value)}
                    placeholder="Bagaimana produk ini menurutmu?"
                  />
                  <button type="submit" disabled={submitting || selectedRating === 0}>
                    {submitting ? 'Mengirim...' : 'Kirim rating'}
                  </button>
                </form>
              ) : (
                <p className="shop-review-login">
                  <Link href={`/auth/login?next=${encodeURIComponent(`/shop/product/${productId}`)}`}>Masuk</Link> untuk memberi rating dan ulasan.
                </p>
              )}
            </div>
          )}

          {reviews.length ? (
            <div className="shop-review-list">
              {reviews.map((review) => (
                <article key={review.id} className="shop-review-item">
                  <div className="shop-review-item-heading">
                    <span>{review.reviewer_name || 'Pelanggan'}</span>
                    <time dateTime={review.created_at}>
                      {new Intl.DateTimeFormat('id-ID', { day: 'numeric', month: 'short', year: 'numeric' }).format(new Date(review.created_at))}
                    </time>
                  </div>
                  <div className="shop-review-stars" aria-label={`${review.rating} dari 5 bintang`}>
                    {Array.from({ length: 5 }, (_, index) => (
                      <Star key={index} size={14} fill={index < review.rating ? 'currentColor' : 'none'} />
                    ))}
                  </div>
                  {review.comment && <p>{review.comment}</p>}
                </article>
              ))}
            </div>
          ) : (
            <p className="shop-review-empty">Belum ada ulasan. Jadilah yang pertama memberi rating.</p>
          )}
        </>
      )}
    </section>
  )
}
