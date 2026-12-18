import type { SupplierOption } from '../models/supplier-option.model';

export function checkoutDefaultSupplier(options: readonly SupplierOption[]): number | null {
    const matches: SupplierOption[] = options.filter(
        ({ title }) => title.trim().replace(/\s+/g, ' ').toLowerCase() === 'покупатель (фрунзе 240)',
    );

    return matches.length === 1 ? matches[0].id : null;
}
