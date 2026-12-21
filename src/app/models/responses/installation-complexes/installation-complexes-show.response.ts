import type { InstallationComplex } from '../../installation-complexes/installation-complex.model';

import type { InstallationComplexRequest } from '../../installation-complexes/installation-complex-request.model';

export interface InstallationComplexesShowResponse {
    data: InstallationComplex & InstallationComplexRequest;
}
