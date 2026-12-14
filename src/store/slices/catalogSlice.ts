import { Aroma, Category, Faq, Perfume, PerfumeSize, PromoSlide } from '../../types';
import { apiService } from '../../services/apiService';
import type { AppSlice } from '../types';

export interface CatalogSlice {
  // Catalog & Master Data
  perfumes: Perfume[];
  categories: Category[];
  sizes: PerfumeSize[];
  aromas: Aroma[];
  promoSlides: PromoSlide[];
  faqs: Faq[];

  // Storefront Filter State
  searchQuery: string;
  selectedCategory: string;
  selectedAroma: string;
  selectedGender: string;
  sortBy: string;

  // Filter Setters
  setSearchQuery: (query: string) => void;
  setSelectedCategory: (category: string) => void;
  setSelectedAroma: (aroma: string) => void;
  setSelectedGender: (gender: string) => void;
  setSortBy: (sortBy: string) => void;

  // Perfume CRUD
  addPerfume: (perfume: Omit<Perfume, 'id' | 'salesCount' | 'rating'>) => Promise<void>;
  updatePerfume: (id: string, perfume: Partial<Perfume>) => Promise<void>;
  deletePerfume: (id: string) => Promise<void>;

  // Category CRUD
  addCategory: (name: string) => Promise<void>;
  updateCategory: (id: string, name: string) => Promise<void>;
  deleteCategory: (id: string) => Promise<void>;

  // Size CRUD
  addSize: (name: string) => Promise<void>;
  updateSize: (id: string, name: string) => Promise<void>;
  deleteSize: (id: string) => Promise<void>;

  // Aroma CRUD
  addAroma: (name: string, description?: string) => Promise<void>;
  updateAroma: (id: string, name: string, description?: string) => Promise<void>;
  deleteAroma: (id: string) => Promise<void>;

  // Promo Slide CRUD
  addPromoSlide: (slide: Omit<PromoSlide, 'id'>) => Promise<void>;
  updatePromoSlide: (id: string, slide: Partial<PromoSlide>) => Promise<void>;
  deletePromoSlide: (id: string) => Promise<void>;

  // FAQ CRUD
  addFaq: (faq: Omit<Faq, 'id'>) => Promise<void>;
  updateFaq: (id: string, faq: Partial<Faq>) => Promise<void>;
  deleteFaq: (id: string) => Promise<void>;
}

export const createCatalogSlice: AppSlice<CatalogSlice> = (set) => ({
  perfumes: [],
  categories: [],
  sizes: [],
  aromas: [],
  promoSlides: [],
  faqs: [],

  searchQuery: '',
  selectedCategory: 'Semua',
  selectedAroma: 'Semua',
  selectedGender: 'Semua',
  sortBy: 'terlaris',

  setSearchQuery: (searchQuery) => set({ searchQuery }),
  setSelectedCategory: (selectedCategory) => set({ selectedCategory }),
  setSelectedAroma: (selectedAroma) => set({ selectedAroma }),
  setSelectedGender: (selectedGender) => set({ selectedGender }),
  setSortBy: (sortBy) => set({ sortBy }),

  addPerfume: async (perfume) => {
    await apiService.perfumes.create(perfume);
    const updated = await apiService.perfumes.getAll();
    set({ perfumes: updated });
  },

  updatePerfume: async (id, perfume) => {
    await apiService.perfumes.update(id, perfume);
    const updated = await apiService.perfumes.getAll();
    set({ perfumes: updated });
  },

  deletePerfume: async (id) => {
    await apiService.perfumes.delete(id);
    const updated = await apiService.perfumes.getAll();
    set({ perfumes: updated });
  },

  addCategory: async (name) => {
    await apiService.categories.create(name);
    const updated = await apiService.categories.getAll();
    set({ categories: updated });
  },

  updateCategory: async (id, name) => {
    await apiService.categories.update(id, name);
    const updated = await apiService.categories.getAll();
    set({ categories: updated });
  },

  deleteCategory: async (id) => {
    await apiService.categories.delete(id);
    const updated = await apiService.categories.getAll();
    set({ categories: updated });
  },

  addSize: async (name) => {
    await apiService.sizes.create(name);
    const updated = await apiService.sizes.getAll();
    set({ sizes: updated });
  },

  updateSize: async (id, name) => {
    await apiService.sizes.update(id, name);
    const updated = await apiService.sizes.getAll();
    set({ sizes: updated });
  },

  deleteSize: async (id) => {
    await apiService.sizes.delete(id);
    const updated = await apiService.sizes.getAll();
    set({ sizes: updated });
  },

  addAroma: async (name, description) => {
    await apiService.aromas.create(name, description);
    const updated = await apiService.aromas.getAll();
    set({ aromas: updated });
  },

  updateAroma: async (id, name, description) => {
    await apiService.aromas.update(id, name, description);
    const updated = await apiService.aromas.getAll();
    set({ aromas: updated });
  },

  deleteAroma: async (id) => {
    await apiService.aromas.delete(id);
    const updated = await apiService.aromas.getAll();
    set({ aromas: updated });
  },

  addPromoSlide: async (slide) => {
    await apiService.promoSlides.create(slide);
    const updated = await apiService.promoSlides.getAll();
    set({ promoSlides: updated });
  },

  updatePromoSlide: async (id, slide) => {
    await apiService.promoSlides.update(id, slide);
    const updated = await apiService.promoSlides.getAll();
    set({ promoSlides: updated });
  },

  deletePromoSlide: async (id) => {
    await apiService.promoSlides.delete(id);
    const updated = await apiService.promoSlides.getAll();
    set({ promoSlides: updated });
  },

  addFaq: async (faq) => {
    await apiService.faqs.create(faq);
    const updated = await apiService.faqs.getAll();
    set({ faqs: updated });
  },

  updateFaq: async (id, faq) => {
    await apiService.faqs.update(id, faq);
    const updated = await apiService.faqs.getAll();
    set({ faqs: updated });
  },

  deleteFaq: async (id) => {
    await apiService.faqs.delete(id);
    const updated = await apiService.faqs.getAll();
    set({ faqs: updated });
  },
});
