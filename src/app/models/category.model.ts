import type { SeoFields } from './seo-fields.model';
import { CategoryAncestor } from './category-ancestor.model';

export interface Category extends SeoFields {
    id: number;
    guid: string | null;
    title: string;
    alias: string;
    parent_id: number | null;
    display: boolean;
    position: number;
    ancestors?: CategoryAncestor[];
    created_at: string;
    updated_at: string;
}
