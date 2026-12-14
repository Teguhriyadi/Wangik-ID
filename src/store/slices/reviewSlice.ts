import { Review } from '../../types';
import { apiService } from '../../services/apiService';
import type { AppSlice } from '../types';

export interface ReviewSlice {
  reviews: Review[];
  currentReviewIndex: number;
  setCurrentReviewIndex: (index: number) => void;
  nextReview: () => void;
  prevReview: () => void;
  submitReview: (review: Omit<Review, 'id' | 'createdAt'>) => Promise<void>;
  addReview: (review: Omit<Review, 'id' | 'createdAt'>) => Promise<void>;
  updateReview: (id: string, review: Partial<Review>) => Promise<void>;
  deleteReview: (id: string) => Promise<void>;
}

export const createReviewSlice: AppSlice<ReviewSlice> = (set, get) => ({
  reviews: [],
  currentReviewIndex: 0,

  setCurrentReviewIndex: (currentReviewIndex) => set({ currentReviewIndex }),

  nextReview: () => {
    const { reviews, currentReviewIndex } = get();
    if (!reviews.length) return;
    set({ currentReviewIndex: (currentReviewIndex + 1) % reviews.length });
  },

  prevReview: () => {
    const { reviews, currentReviewIndex } = get();
    if (!reviews.length) return;
    set({ currentReviewIndex: (currentReviewIndex - 1 + reviews.length) % reviews.length });
  },

  submitReview: async (review) => {
    await apiService.reviews.create(review);
    const [reviewsData, perfumesData] = await Promise.all([
      apiService.reviews.getAll(),
      apiService.perfumes.getAll(),
    ]);
    set({ reviews: reviewsData, perfumes: perfumesData });
  },

  addReview: async (review) => {
    await apiService.reviews.create(review);
    const [reviewsData, perfumesData] = await Promise.all([
      apiService.reviews.getAll(),
      apiService.perfumes.getAll(),
    ]);
    set({ reviews: reviewsData, perfumes: perfumesData });
  },

  updateReview: async (id, review) => {
    await apiService.reviews.update(id, review);
    const [reviewsData, perfumesData] = await Promise.all([
      apiService.reviews.getAll(),
      apiService.perfumes.getAll(),
    ]);
    set({ reviews: reviewsData, perfumes: perfumesData });
  },

  deleteReview: async (id) => {
    await apiService.reviews.delete(id);
    const [reviewsData, perfumesData] = await Promise.all([
      apiService.reviews.getAll(),
      apiService.perfumes.getAll(),
    ]);
    set({ reviews: reviewsData, perfumes: perfumesData });
  },
});
