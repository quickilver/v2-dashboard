import type { TagModel } from './tag.model';

export interface PageModel {
    id: number;
    tags?: TagModel[];
    title: string;
    alias: string;
    h1: string | null;
    content: string | null;
    seo_title: string | null;
    seo_description: string | null;
    seo_keywords: string | null;
    position: number;
    display: boolean;
    created_at: string;
    updated_at: string;
}
