export interface AvtomasterCategory {
    id: number;
    parent_id: number | null;
    title: string;
    category_ids: number[];
    margin: number | null;
}
