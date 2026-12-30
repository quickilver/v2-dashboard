import type { SeoFields } from '../seo-fields.model';
import type { OurWorkPhoto } from './our-work-photo.model';

export interface OurWork extends SeoFields {
    id: number;
    name: string;
    car: string;
    description: string | null;
    photos: OurWorkPhoto[];
    created_at: string;
    updated_at: string;
}
