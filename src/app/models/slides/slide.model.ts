import type { TagModel } from '../tag.model';

export interface Slide {
    id: number;
    tags?: TagModel[];
    picture: string;
    title: string;
    description: string | null;
    alias: string;
    href: string | null;
    button: string | null;
    display: boolean;
    created_at: string;
    updated_at: string;
    position: number;
}
