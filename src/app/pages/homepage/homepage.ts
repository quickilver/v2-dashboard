import { DatePipe, DecimalPipe } from '@angular/common';
import { ChangeDetectionStrategy, Component, computed, inject, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { QuickNavigationComponent } from '../../components/quick-navigation/quick-navigation';
import { SkeletonComponent } from '../../components/skeleton/skeleton';
import type { ModuleModel } from '../../models/module.model';
import type { OrderModel } from '../../models/order.model';
import { AuthService } from '../../services/auth.service';
import { OrderService } from '../../services/order.service';
import { PopupService } from '../../services/popup.service';

@Component({
    selector: 'app-homepage',
    standalone: true,
    imports: [DatePipe, DecimalPipe, RouterLink, QuickNavigationComponent, SkeletonComponent],
    templateUrl: './homepage.html',
    styleUrl: './homepage.scss',
    changeDetection: ChangeDetectionStrategy.OnPush,
})
export class HomepageComponent {
    private readonly auth = inject(AuthService);
    private readonly orderService = inject(OrderService);
    private readonly popup = inject(PopupService);

    readonly welcomeTitle = computed<string>(() => {
        const name: string | undefined = this.auth.user()?.name;
        return name ? 'Добро пожаловать, ' + name : 'Добро пожаловать';
    });
    readonly today: string = new Intl.DateTimeFormat('ru-RU', { dateStyle: 'full' }).format();
    readonly canViewOrders = signal<boolean>(false);
    readonly orders = signal<OrderModel[]>([]);
    readonly loadingOrders = signal<boolean>(false);
    readonly ordersFailed = signal<boolean>(false);

    onModulesLoaded(modules: ModuleModel[]): void {
        const canViewOrders: boolean = modules.some((module) =>
            ['/orders', '/orders/'].includes(module.path),
        );
        this.canViewOrders.set(canViewOrders);
        if (canViewOrders) void this.loadOrders();
    }

    async openOrder(order?: OrderModel): Promise<void> {
        const { OrdersEditorComponent } =
            await import('../../components/modules/orders/orders-editor/orders-editor');
        await this.popup.open(
            order ? 'Заказ ' + order.number : 'Создание заказа',
            OrdersEditorComponent,
            order ? { id: order.id } : {},
            'order-editor-dialog',
        );
        await this.loadOrders();
    }

    private async loadOrders(): Promise<void> {
        this.loadingOrders.set(true);
        this.ordersFailed.set(false);
        try {
            const response = await this.orderService.index({
                page: 1,
                per_page: 5,
                sort: 'id',
                direction: 'desc',
            });
            this.orders.set(response.data);
        } catch {
            this.ordersFailed.set(true);
        } finally {
            this.loadingOrders.set(false);
        }
    }
}
