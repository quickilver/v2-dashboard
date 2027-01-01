import type { ApiKeyMethod } from '../../../models/api-keys/api-key-method.model';

export interface ApiKeyMethodGroup {
    key: string;
    title: string;
    methods: ApiKeyMethod[];
}
