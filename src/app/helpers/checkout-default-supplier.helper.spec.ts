import { describe, expect, it } from 'vitest';
import { checkoutDefaultSupplier } from './checkout-default-supplier.helper';

describe('checkoutDefaultSupplier', () => {
    it('uses the single exact normalized buyer, not a similarly named return supplier', () => {
        expect(
            checkoutDefaultSupplier([
                { id: 1, title: 'Возврат покупателя (Фрунзе 240)' },
                { id: 2, title: ' Покупатель (фрунзе   240) ' },
            ]),
        ).toBe(2);
    });

    it('does not default to a missing or ambiguous supplier', () => {
        expect(checkoutDefaultSupplier([])).toBeNull();
        expect(
            checkoutDefaultSupplier([
                { id: 1, title: 'Покупатель (Фрунзе 240)' },
                { id: 2, title: 'покупатель (фрунзе 240)' },
            ]),
        ).toBeNull();
    });
});
