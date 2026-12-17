import type { OurWorkPhoto } from './our-work-photo.model';

export interface OurWork {
    id: number;
    name: string;
    car: string;
    description: string | null;
    photos: OurWorkPhoto[];
    created_at: string;
    updated_at: string;
}
