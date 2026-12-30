import type { SeoFields } from '../seo-fields.model';
export interface InstallationComplex extends SeoFields {
    id: number;
    name: string;
    position: number;
    description: string | null;
}
