export { offerService } from './services/offerService';
export {
  useCategories,
  useOffersInfinite,
  useOffer,
  useRecommendedOffers,
} from './hooks/useOffers';
export { useSavedOffers, useSavedOfferIds, useToggleSaveOffer } from './hooks/useSavedOffers';
export { OfferCard, dealTag } from './components/OfferCard';
export { OfferList } from './components/OfferList';
export { CategoryChips } from './components/CategoryChips';
export { SearchBar } from './components/SearchBar';
export type { OfferFilters, OfferPage } from './types';
