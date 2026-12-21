export interface DashboardCountersResponse {
    data: {
        orders_in_initial_status: number | null;
        unprocessed_installation_bookings: number | null;
    };
}
