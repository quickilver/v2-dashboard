import type { MetaModel } from '../meta.model';
import type { ApiKeyModel } from './api-key.model';

export interface ApiKeyIndexResponse {
    data: ApiKeyModel[];
    meta: MetaModel;
}
