import type { SupplierModel } from './supplier.model';

export type SupplierOption = Pick<SupplierModel, 'id' | 'title'>;
