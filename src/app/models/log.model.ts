import { UserModel } from './user.model';
import type { LogApiKey } from './log-api-key.model';

export type LogEvent = 'updated' | 'created' | 'deleted' | 'restored';

export interface LogModel {
    id: number;
    event: LogEvent;
    model_type: string;
    model_id: number;
    user_id: number | null;
    api_key_id: number | null;
    api_key: LogApiKey | null;
    old_values: Record<string, unknown> | null;
    new_values: Record<string, unknown> | null;
    created_at: string;
    user: UserModel | null;
}
