export interface PageIndexParams {
    tags?: number[];
    page?: number;
    per_page?: number;
    query?: string;
    sort?: string;
    direction?: 'asc' | 'desc';
}
