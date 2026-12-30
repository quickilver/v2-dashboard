import type { TagModel } from '../tag.model';
import { Category } from '../category.model';
import { ProductAttribute } from './product-attribute.model';
import { ProductPrice } from './product-price.model';
import { ProductStore } from './product-store.model';
import { ProductPictureModel } from './product-picture.model';

export interface ProductFull {
    id: number;
    guid: string;
    title: string;
    alias?: string | null;
    sku: string;
    description: string;
    seo_title: string | null;
    seo_description: string | null;
    seo_keywords: string | null;
    display: boolean;
    tags?: TagModel[];
    categories: Category[];
    attribute: ProductAttribute[];
    prices: ProductPrice[];
    stores: ProductStore[];
    pictures: ProductPictureModel[];
    created_at: string;
    updated_at: string;
}
