import type { SeoFields } from '../seo-fields.model';
export interface OurWorkRequest extends SeoFields {
    name: string;
    car: string;
    description: string | null;
}
