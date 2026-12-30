import { CategoryAncestor } from './category-ancestor.model';

export interface Category {
    id: number;
    guid: string | null;
    title: string;
    seo_title?: string | null;
    seo_description?: string | null;
    seo_keywords?: string | null;
    alias: string;
    parent_id: number | null;
    display: boolean;
    position: number;
    ancestors?: CategoryAncestor[];
    created_at: string;
    updated_at: string;
}
