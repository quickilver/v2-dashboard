import type { MetaModel } from '../../meta.model';
import type { InstallationComplex } from '../../installation-complexes/installation-complex.model';

export interface InstallationComplexesIndexResponse {
    data: InstallationComplex[];
    meta: MetaModel;
}
