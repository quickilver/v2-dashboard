export interface ApiKeyModel {
    id: number;
    title: string;
    expired_at: string | null;
    full_access: boolean;
    with_auth: boolean;
    methods?: string[];
}
