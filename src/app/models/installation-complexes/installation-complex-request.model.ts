import type { InstallationServicePrice } from './installation-service-price.model';

export interface InstallationComplexRequest {
    name: string;
    position: number;
    description: string | null;
    prices: InstallationServicePrice[];
}
