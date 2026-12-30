export interface AccountIndexParams {
    page?: number;
    per_page?: number;
    query?: string;
    sort?: string;
    direction?: 'asc' | 'desc';
    tags?: number[];
    is_blocked?: boolean | null;
}
