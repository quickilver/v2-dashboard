export interface InstallationBooking {
    id: number;
    order_id: number | null;
    full_name: string;
    phone: string;
    car_info: string;
    processed: boolean;
    created_at: string;
    updated_at: string;
}
