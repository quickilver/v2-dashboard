import type { ProductIndex } from '../products/product-short.model';

export interface CheckoutDraft {
    paymentId: number | null;
    supplierId?: number | null;
    products: ProductIndex[];
    counts: Record<number, number>;
    amounts: Record<number, number>;
}
