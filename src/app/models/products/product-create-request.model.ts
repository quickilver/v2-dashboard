import { ProductAttributeValueRequest } from './product-attribute-value-request.model';
import { ProductPriceRequest } from './product-price-request.model';
import { ProductStoreRequest } from './product-store-request.model';

export interface ProductCreateRequest {
    title: string;
    alias?: string | null;
    display?: boolean;
    sku: string;
    description?: string | null;
    seo_title?: string | null;
    seo_description?: string | null;
    seo_keywords?: string | null;
    tag_ids?: number[];
    categories: number[];
    attribute_values: ProductAttributeValueRequest[];
    prices: ProductPriceRequest[];
    stores: ProductStoreRequest[];
}
