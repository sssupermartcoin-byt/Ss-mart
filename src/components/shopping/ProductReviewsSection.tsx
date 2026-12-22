import React, { useState } from 'react';
import { ProductReview, ShopProduct } from '../../types';
import { Star, CheckCircle2, MessageSquare, PlusCircle, Sparkles, Send } from 'lucide-react';
import { addProductReview, getProductReviews } from '../../utils/shopEngine';

interface ProductReviewsSectionProps {
  product: ShopProduct;
  onReviewAdded?: () => void;
}

export const ProductReviewsSection: React.FC<ProductReviewsSectionProps> = ({
  product,
  onReviewAdded,
}) => {
  const [hasReviewedThisProduct, setHasReviewedThisProduct] = useState<boolean>(() => {
    if (typeof window === 'undefined') return false;
    return localStorage.getItem(`ss_prod_rev_${product.id}`) === 'true';
  });
  const [reviews, setReviews] = useState<ProductReview[]>(() =>
    getProductReviews(product.id, product.reviews)
  );
  const [isWritingReview, setIsWritingReview] = useState(false);
  const [newRating, setNewRating] = useState(5);
  const [hoverRating, setHoverRating] = useState(0);
  const [authorName, setAuthorName] = useState('');
  const [comment, setComment] = useState('');
  const [submittedMessage, setSubmittedMessage] = useState(false);

  const handleSubmitReview = (e: React.FormEvent) => {
    e.preventDefault();
    if (!comment.trim()) return;

    const newRev = addProductReview(product.id, {
      productId: product.id,
      authorName: authorName.trim() || 'Verified Customer',
      rating: newRating,
      comment: comment.trim(),
      verifiedPurchase: true,
    });

    setReviews(newRev);
    setComment('');
    setAuthorName('');
    setIsWritingReview(false);
    setHasReviewedThisProduct(true);
    if (typeof window !== 'undefined') {
      localStorage.setItem(`ss_prod_rev_${product.id}`, 'true');
    }
    setSubmittedMessage(true);
    setTimeout(() => setSubmittedMessage(false), 3500);

    if (onReviewAdded) onReviewAdded();
  };

  // Compute average rating
  const avgRating =
    reviews.length > 0
      ? (reviews.reduce((acc, r) => acc + r.rating, 0) / reviews.length).toFixed(1)
      : product.rating.toFixed(1);

  return (
    <div className="bg-slate-50/80 rounded-2xl p-4 sm:p-5 border border-slate-200/80 space-y-4 text-left">
      {/* Header with summary rating */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b border-slate-200">
        <div className="flex items-center gap-3">
          <div className="w-12 h-12 rounded-xl bg-amber-400/20 border border-amber-300 text-amber-900 flex flex-col items-center justify-center font-black">
            <span className="text-base font-black font-mono leading-none">{avgRating}</span>
            <div className="flex items-center gap-0.5 mt-0.5">
              {[1, 2, 3, 4, 5].map((s) => (
                <Star
                  key={s}
                  className={`w-2 h-2 ${
                    s <= Math.round(Number(avgRating))
                      ? 'fill-amber-500 text-amber-500'
                      : 'text-slate-300'
                  }`}
                />
              ))}
            </div>
          </div>
          <div>
            <h4 className="text-sm font-black text-slate-900 flex items-center gap-1.5">
              <span>Customer Reviews & Ratings</span>
              <span className="text-xs bg-slate-200 text-slate-700 px-2 py-0.5 rounded-full font-mono">
                {reviews.length}
              </span>
            </h4>
            <p className="text-[11px] text-slate-500 font-medium">
              வாடிக்கையாளர் கருத்துகள் மற்றும் மதிப்பீடுகள்
            </p>
          </div>
        </div>

        {!hasReviewedThisProduct ? (
          <button
            type="button"
            onClick={() => setIsWritingReview(!isWritingReview)}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-xs font-bold transition-all cursor-pointer shadow-2xs self-start sm:self-auto"
          >
            <PlusCircle className="w-3.5 h-3.5" />
            <span>{isWritingReview ? 'Close Form' : 'Write a Review'}</span>
          </button>
        ) : (
          <div className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs font-bold self-start sm:self-auto shadow-2xs">
            <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" />
            <span>Review Submitted (மதிப்பீடு செய்யப்பட்டது)</span>
          </div>
        )}
      </div>

      {/* Success notification */}
      {submittedMessage && (
        <div className="p-3 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs font-bold flex items-center gap-2 animate-fadeIn">
          <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
          <span>நன்றி! உங்கள் கருத்து வெற்றிகரமாகப் பதிவிடப்பட்டது. (Review submitted!)</span>
        </div>
      )}

      {/* Write a Review Form */}
      {isWritingReview && (
        <form
          onSubmit={handleSubmitReview}
          className="p-4 rounded-xl bg-white border border-slate-200 space-y-3 animate-fadeIn shadow-xs"
        >
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold text-slate-800">Rate this product:</span>
            <div className="flex items-center gap-1">
              {[1, 2, 3, 4, 5].map((star) => (
                <button
                  key={star}
                  type="button"
                  onClick={() => setNewRating(star)}
                  onMouseEnter={() => setHoverRating(star)}
                  onMouseLeave={() => setHoverRating(0)}
                  className="p-1 cursor-pointer transition-transform hover:scale-110"
                >
                  <Star
                    className={`w-5 h-5 ${
                      star <= (hoverRating || newRating)
                        ? 'fill-amber-400 text-amber-400'
                        : 'text-slate-300'
                    }`}
                  />
                </button>
              ))}
              <span className="text-xs font-black text-amber-700 ml-1 font-mono">
                {newRating}/5
              </span>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
            <div>
              <label className="text-[11px] font-bold text-slate-600 block mb-1">
                Your Name (பெயர்)
              </label>
              <input
                type="text"
                value={authorName}
                onChange={(e) => setAuthorName(e.target.value)}
                placeholder="e.g. Ramesh K. (Salem)"
                className="w-full px-3 py-1.5 rounded-lg border border-slate-200 text-xs focus:outline-hidden focus:border-[#E6007E]"
              />
            </div>
          </div>

          <div>
            <label className="text-[11px] font-bold text-slate-600 block mb-1">
              Your Review / Feedback (உங்கள் கருத்து) *
            </label>
            <textarea
              required
              rows={2}
              value={comment}
              onChange={(e) => setComment(e.target.value)}
              placeholder="Tell others about product freshness, packaging, and value..."
              className="w-full px-3 py-2 rounded-lg border border-slate-200 text-xs focus:outline-hidden focus:border-[#E6007E]"
            />
          </div>

          <div className="flex items-center justify-end gap-2">
            <button
              type="button"
              onClick={() => setIsWritingReview(false)}
              className="px-3 py-1.5 rounded-lg border border-slate-200 text-slate-600 text-xs font-bold hover:bg-slate-50 cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="px-4 py-1.5 rounded-lg bg-[#E6007E] hover:bg-[#c8006e] text-white text-xs font-black flex items-center gap-1.5 cursor-pointer shadow-xs"
            >
              <Send className="w-3.5 h-3.5" />
              <span>Submit Review</span>
            </button>
          </div>
        </form>
      )}

      {/* Reviews List */}
      <div className="space-y-2.5 max-h-60 overflow-y-auto pr-1">
        {reviews.length === 0 ? (
          <p className="text-xs text-slate-400 italic py-2">
            No reviews yet. Be the first to review this product!
          </p>
        ) : (
          reviews.map((rev) => (
            <div
              key={rev.id}
              className="p-3 rounded-xl bg-white border border-slate-100 shadow-2xs space-y-1"
            >
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-1.5">
                  <span className="text-xs font-bold text-slate-900">{rev.authorName}</span>
                  {rev.verifiedPurchase && (
                    <span className="inline-flex items-center gap-0.5 text-[9px] font-bold text-emerald-700 bg-emerald-50 border border-emerald-200 px-1.5 py-0.2 rounded-full">
                      <CheckCircle2 className="w-2.5 h-2.5 text-emerald-600" />
                      <span>Verified Buyer</span>
                    </span>
                  )}
                </div>
                <div className="flex items-center gap-0.5">
                  {[1, 2, 3, 4, 5].map((s) => (
                    <Star
                      key={s}
                      className={`w-3 h-3 ${
                        s <= rev.rating
                          ? 'fill-amber-400 text-amber-400'
                          : 'text-slate-200'
                      }`}
                    />
                  ))}
                </div>
              </div>
              <p className="text-xs text-slate-600 leading-relaxed">{rev.comment}</p>
              <span className="text-[10px] text-slate-400 font-mono block">
                {rev.date || 'Recently'}
              </span>
            </div>
          ))
        )}
      </div>
    </div>
  );
};
