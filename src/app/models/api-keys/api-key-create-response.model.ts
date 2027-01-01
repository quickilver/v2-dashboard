import type { ApiKeyModel } from './api-key.model';

export interface ApiKeyCreateResponse {
    data: ApiKeyModel;
    secret: string;
}
