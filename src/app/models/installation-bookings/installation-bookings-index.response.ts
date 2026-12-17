import type { MetaModel } from '../meta.model';
import type { InstallationBooking } from './installation-booking.model';

export interface InstallationBookingsIndexResponse {
    data: InstallationBooking[];
    meta: MetaModel;
}
