import { NgTemplateOutlet } from '@angular/common';
import { HttpErrorResponse } from '@angular/common/http';
import { ChangeDetectionStrategy, Component, DestroyRef, OnInit, computed, effect, inject, signal, viewChild } from '@angular/core';
import { PaymentModel } from '../../models/payment.model';
import type { SelectOption } from '../../models/fields/select-option.model';
import type { SupplierOption } from '../../models/supplier-option.model';
import { checkoutDefaultSupplier } from '../../helpers/checkout-default-supplier.helper';
import { ProductIndex } from '../../models/products/product-short.model';
import { OrderCreateRequest } from '../../models/orders/order-create-request.model';
import type { OrderProductRequest } from '../../models/orders/order-product-request.model';
import { OrderProductsHelper } from '../../helpers/order-products.helper';
import { AuthService } from '../../services/auth.service';
import { NotificationService } from '../../services/notification.service';
import { PopupService } from '../../services/popup.service';
import { OrderService } from '../../services/order.service';
import { SelectFieldComponent } from '../fields/select-field/select-field';
import { OrderReportsComponent } from '../modules/reports/order-reports/order-reports';
import { OrdersProductsTabComponent } from '../modules/orders/orders-products-tab/orders-products-tab';
import type { CheckoutDraft } from '../../models/checkout/checkout-draft.model';

const CHECKOUT_STATUS_ID = 5;

@Component({
    selector: 'app-checkout',
    standalone: true,
    imports: [NgTemplateOutlet, SelectFieldComponent, OrdersProductsTabComponent, OrderReportsComponent],
    templateUrl: './checkout.html',
    styleUrl: './checkout.scss',
    changeDetection: ChangeDetectionStrategy.OnPush,
})
export class CheckoutComponent implements OnInit {
    private readonly orderService = inject(OrderService);
    private readonly popupService = inject(PopupService);
    private readonly notificationService = inject(NotificationService);
    private readonly destroyRef = inject(DestroyRef);
    private readonly authService = inject(AuthService);
    private readonly storageKey = this.checkoutStorageKey();
    private draftStarted = false;
    private readonly productsTab = viewChild(OrdersProductsTabComponent);
    private readonly orderReports = viewChild(OrderReportsComponent);
    private lastWrittenDraft: string | null = null;
    private readonly savedDraft = signal<CheckoutDraft | null>(this.readDraft());
    readonly canResumeDraft = computed<boolean>(() => this.savedDraft() !== null);

    readonly payments = signal<Pick<PaymentModel, 'id' | 'title'>[]>([]);
    readonly paymentId = signal<number | null>(null);
    readonly paymentsLoading = signal<boolean>(true);
    readonly paymentsError = signal<boolean>(false);

    private readonly suppliers = signal<SupplierOption[]>([]);
    private readonly supplierChoice = signal<number | null | undefined>(undefined);
    readonly suppliersLoading = signal<boolean>(true);
    readonly suppliersError = signal<boolean>(false);
    readonly supplierOptions = computed<SelectOption[]>(() =>
        this.suppliers().map((supplier) => ({ value: supplier.id, label: supplier.title })),
    );
    readonly supplierId = computed<number | null>(() => {
        const requested: number | null | undefined = this.supplierChoice();
        if (requested === undefined) return checkoutDefaultSupplier(this.suppliers());

        return this.suppliers().some((supplier) => supplier.id === requested) ? requested! : null;
    });
    readonly products = signal<ProductIndex[]>([]);
    readonly counts = signal<Record<number, number>>({});
    readonly amounts = signal<Record<number, number>>({});

    readonly pendingPrices = signal<number>(0);
    readonly saving = signal<boolean>(false);

    readonly canSubmit = computed<boolean>(
        () =>
            this.paymentId() !== null &&
            !this.suppliersLoading() &&
            !this.suppliersError() &&
            this.pendingPrices() === 0 &&
            !this.saving(),
    );

    constructor() {
        effect(() => this.persistDraft());
        this.destroyRef.onDestroy(() => this.persistDraft());
    }

    ngOnInit(): void {
        void this.loadPayments();
        void this.loadSuppliers();
    }

    resumeDraft(): void {
        const draft: CheckoutDraft | null = this.savedDraft();
        if (!draft) return;

        this.draftStarted = true;
        this.savedDraft.set(null);
        this.supplierChoice.set(draft.supplierId);
        this.products.set(draft.products);
        this.counts.set(draft.counts);
        this.amounts.set(draft.amounts);

        const options = this.payments();
        if (this.paymentsLoading() || options.some((payment) => payment.id === draft.paymentId)) {
            this.paymentId.set(draft.paymentId);
        } else {
            this.paymentId.set(options[0]?.id ?? null);
        }
    }

    private checkoutStorageKey(): string | null {
        const userId: number | undefined = this.authService.user()?.id;
        return userId === undefined ? null : `checkout-draft:v1:${userId}`;
    }

    private readDraft(): CheckoutDraft | null {
        if (!this.storageKey) return null;

        try {
            const raw: string | null = localStorage.getItem(this.storageKey);
            if (!raw) return null;

            const draft: CheckoutDraft | null = JSON.parse(raw);
            if (
                !draft ||
                (draft.supplierId != null && !Number.isInteger(draft.supplierId)) ||
                !Array.isArray(draft.products) ||
                !draft.counts ||
                !draft.amounts
            ) {
                return null;
            }

            this.lastWrittenDraft = raw;
            return draft;
        } catch {
            return null;
        }
    }

    private persistDraft(): void {
        if (!this.storageKey) return;

        const paymentId: number | null = this.paymentId();
        const supplierId: number | null | undefined = this.supplierChoice();
        const products: ProductIndex[] = this.products();
        const counts: Record<number, number> = this.counts();
        const amounts: Record<number, number> = this.amounts();
        const hasInput: boolean =
            supplierId !== undefined ||
            products.length > 0 ||
            (paymentId !== null && paymentId !== this.payments()[0]?.id);

        if (!hasInput) {
            if (this.draftStarted) this.clearStoredDraft();
            return;
        }

        this.draftStarted = true;
        this.savedDraft.set(null);

        const draft: CheckoutDraft = {
            paymentId,
            supplierId,
            products,
            counts: Object.fromEntries(
                products.map(({ id }) => [id, OrderProductsHelper.getCount(counts, id)]),
            ),
            amounts: Object.fromEntries(
                products.map(({ id }) => [id, OrderProductsHelper.getAmount(amounts, id)]),
            ),
        };

        try {
            const value: string = JSON.stringify(draft);
            localStorage.setItem(this.storageKey, value);
            this.lastWrittenDraft = value;
        } catch {
            // Storage can be unavailable in private mode or when the quota is exceeded.
        }
    }

    private clearStoredDraft(): void {
        if (!this.storageKey || this.lastWrittenDraft === null) return;

        try {
            if (localStorage.getItem(this.storageKey) === this.lastWrittenDraft) {
                localStorage.removeItem(this.storageKey);
            }
            this.lastWrittenDraft = null;
        } catch {
            // Storage may be blocked by the browser.
        }
    }

    cancel(): void {
        if (!this.saving()) {
            this.popupService.resolve();
        }
    }

    async submit(): Promise<void> {
        if (!this.canSubmit()) return;
        if (this.products().length === 0) {
            this.notificationService.error('Добавьте хотя бы один товар');
            return;
        }

        const counts: Record<number, number> = this.counts();
        const amounts: Record<number, number> = this.amounts();
        const products: OrderProductRequest[] = [];

        for (const product of this.products()) {
            const count: number = OrderProductsHelper.getCount(counts, product.id);
            const amount: number = OrderProductsHelper.getAmount(amounts, product.id);

            if (!Number.isInteger(count) || count < 1 || count > (product.total_count ?? 0)) {
                this.notificationService.error(`Проверьте количество товара «${product.title}»`);
                return;
            }

            if (!Number.isInteger(amount) || amount < 0) {
                this.notificationService.error(`Проверьте цену товара «${product.title}»`);
                return;
            }

            products.push({ product_id: product.id, title: product.title, amount, count });
        }

        const payload: OrderCreateRequest = {
            status_id: CHECKOUT_STATUS_ID,
            payment_id: this.paymentId(),
            supplier_id: this.supplierId(),
            products,
        };

        this.saving.set(true);
        try {
            const { data } = await this.orderService.create(payload);
            this.clearStoredDraft();
            this.notificationService.success(`Заказ №${data.number} оформлен`);
            if (!this.destroyRef.destroyed) {
                this.resetForm();
                void this.orderReports()?.loadOrders();
            }
        } catch (error: unknown) {
            const message: unknown = error instanceof HttpErrorResponse ? error.error?.message : null;
            this.notificationService.error(
                typeof message === 'string' ? message : 'Не удалось оформить заказ',
            );
        } finally {
            this.saving.set(false);
        }
    }

    private resetForm(): void {
        this.draftStarted = false;
        this.savedDraft.set(null);
        this.products.set([]);
        this.counts.set({});
        this.amounts.set({});
        this.supplierChoice.set(undefined);
        this.paymentId.set(this.payments()[0]?.id ?? null);
        this.productsTab()?.clearSearch();
    }

    setSupplierId(value: number | string | null): void {
        this.supplierChoice.set(value === null ? null : Number(value));
    }

    async loadSuppliers(): Promise<void> {
        this.suppliersLoading.set(true);
        this.suppliersError.set(false);
        try {
            this.suppliers.set(await this.orderService.supplierOptions());
        } catch {
            this.suppliersError.set(true);
        } finally {
            this.suppliersLoading.set(false);
        }
    }

    private async loadPayments(): Promise<void> {
        try {
            const { data } = await this.orderService.paymentOptions();
            this.payments.set(data);
            const currentPaymentId: number | null = this.paymentId();
            if (!data.some((payment) => payment.id === currentPaymentId)) {
                this.paymentId.set(data[0]?.id ?? null);
            }
        } catch {
            this.paymentsError.set(true);
        } finally {
            this.paymentsLoading.set(false);
        }
    }
}
