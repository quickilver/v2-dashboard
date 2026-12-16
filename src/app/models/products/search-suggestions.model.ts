import type { SearchTap } from './search-tap.model';
import type { SearchCategory } from './search-category.model';

export interface SearchSuggestions {
    taps: SearchTap[];
    queries: string[];
    categories: SearchCategory[];
}
