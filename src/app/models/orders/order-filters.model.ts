export interface OrderFilters {
    query: string;
    status_id: number | null;
    hide_checkout_orders: boolean;
    account_id: number | null;
    product_id: number | null;
    date_from: string;
    date_to: string;
}
