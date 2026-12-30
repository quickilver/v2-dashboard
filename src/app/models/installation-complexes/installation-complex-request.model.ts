import type { SeoFields } from '../seo-fields.model';
import type { InstallationServicePrice } from './installation-service-price.model';

export interface InstallationComplexRequest extends SeoFields {
    name: string;
    position: number;
    description: string | null;
    prices: InstallationServicePrice[];
}
