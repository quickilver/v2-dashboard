import type { LogIndexParams } from '../../../models/params/log-index.params';
import type { UserShort } from '../../../models/users/user-short.model';

export interface LogFilters {
    event: LogIndexParams['event'] | null;
    user: UserShort | null;
    apiKeyId: number | null;
}
