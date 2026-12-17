import type { ProductOrderPrice } from './product-order-price.model';
import type { ProductPictureShort } from './product-picture-short.model';

export interface ProductIndex {
    id: number;
    title: string;
    sku: string;
    description: string;
    display: boolean;
    picture: ProductPictureShort | null;
    total_count?: number;
    order_price?: ProductOrderPrice | null;
    created_at: string;
    updated_at: string;
}
