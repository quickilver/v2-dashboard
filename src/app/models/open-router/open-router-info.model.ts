export interface OpenRouterInfo {
    limit?: number | null;
    limit_remaining?: number | null;
    limit_reset?: string | null;
    usage: number;
    usage_daily?: number;
    usage_weekly?: number;
    usage_monthly?: number;
    is_free_tier?: boolean;
    expires_at?: string | null;
    account_balance: number | null;
}
