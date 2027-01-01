export interface LogRow {
    id: number;
    event: string;
    model_type: string;
    model_id: number;
    user_id: number | null;
    user: string;
    api_key: string;
    created_at: string;
}
