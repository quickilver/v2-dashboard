import type { SearchSuggestions } from '../../products/search-suggestions.model';
import { MetaModel } from '../../meta.model';
import { ProductIndex } from '../../products/product-short.model';

export interface ProductsIndexResponse {
    data: ProductIndex[];
    meta: MetaModel;
    suggestions?: SearchSuggestions;
    default_price_currency?: string | null;
}
