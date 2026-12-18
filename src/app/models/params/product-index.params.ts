import type { ProductAttributeFilter } from '../products/product-attribute-filter.model';
import type { ProductPriceFilter } from '../products/product-price-filter.model';

export interface ProductIndexParams {
    page?: number;
    per_page?: number;
    query?: string;
    smart_search?: string;
    in_stock_only?: boolean;
    include_default_price?: boolean;
    sort?: string;
    direction?: 'asc' | 'desc';
    categories?: number[];
    stores?: number[];
    tags?: number[];
    prices?: ProductPriceFilter[];
    attributes?: ProductAttributeFilter[];
}
