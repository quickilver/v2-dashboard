export interface AttributeIndexParams {
    is_filter?: 0 | 1;
    page?: number;
    per_page?: number;
    query?: string | number;
    sort?: string;
    direction?: 'asc' | 'desc';
}
