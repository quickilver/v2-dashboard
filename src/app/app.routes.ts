import { Routes } from '@angular/router';
import { LoginComponent } from './pages/login/login';
import { SectionPageComponent } from './components/section-page/section-page';
import { HomepageComponent } from './pages/homepage/homepage';
import { CatalogPageComponent } from './pages/catalog/catalog';
import { PurchasingPageComponent } from './pages/purchasing/purchasing';
import { ContentPageComponent } from './pages/content/content';
import { ReportsPageComponent } from './pages/reports/reports';
import { ProductsListingComponent } from './modules/products/products-listing/products-listing';
import { StoreListingComponent } from './modules/stores/store-listing/store-listing';
import { PricesListingComponent } from './modules/prices/prices-listing/prices-listing';
import { CategoriesListingComponent } from './modules/categories/categories-listing/categories-listing';
import { AttributesListingComponent } from './modules/attributes/attributes-listing/attributes-listing';
import { UsersListingComponent } from './modules/users/users-listing/users-listing';
import { SettingsListingComponent } from './modules/settings/settings-listing/settings-listing';
import { SlidesListingComponent } from './modules/slides/slides-listing/slides-listing';
import { PagesListingComponent } from './modules/pages/pages-listing/pages-listing';
import { LogListingComponent } from './modules/logs/log-listing/log-listing';
import { PaymentsListingComponent } from './modules/payments/payments-listing/payments-listing';
import { DeliveriesListingComponent } from './modules/deliveries/deliveries-listing/deliveries-listing';
import { StatusesListingComponent } from './modules/statuses/statuses-listing/statuses-listing';
import { SuppliersListingComponent } from './modules/suppliers/suppliers-listing/suppliers-listing';
import { BackupListingComponent } from './modules/backups/backup-listing/backup-listing';
import { AccountsListingComponent } from './modules/accounts/accounts-listing/accounts-listing';
import { TasksBoardComponent } from './modules/tasks/tasks-board/tasks-board';

export const routes: Routes = [
    { path: 'login', component: LoginComponent, title: 'Вход' },
    { path: '', component: HomepageComponent, title: 'Главная' },
    {
        path: 'profile',
        loadComponent: () => import('./pages/profile/profile').then((module) => module.ProfileComponent),
        title: 'Профиль пользователя',
    },
    { path: 'catalog', component: CatalogPageComponent, title: 'Каталог' },
    { path: 'catalog/categories', component: CategoriesListingComponent, title: 'Категории' },
    { path: 'catalog/products', component: ProductsListingComponent, title: 'Товары' },
    { path: 'catalog/stores', component: StoreListingComponent, title: 'Склады' },
    { path: 'catalog/prices', component: PricesListingComponent, title: 'Цены' },
    { path: 'catalog/attributes', component: AttributesListingComponent, title: 'Характеристики' },
    { path: 'purchasing', component: PurchasingPageComponent, title: 'Закупка' },
    { path: 'content', component: ContentPageComponent, title: 'Контент' },
    { path: 'reports', component: ReportsPageComponent, title: 'Отчёты' },
    {
        path: 'reports/orders',
        loadComponent: () =>
            import('./modules/reports/order-reports/order-reports').then(
                (module) => module.OrderReportsComponent,
            ),
        title: 'Отчёт по продажам',
    },
    {
        path: 'reports/receives',
        loadComponent: () =>
            import('./modules/reports/receive-reports/receive-reports').then(
                (module) => module.ReceiveReportsComponent,
            ),
        title: 'Отчёт по поступлениям',
    },
    {
        path: 'team',
        component: SectionPageComponent,
        title: 'Команда',
        data: { sectionPath: '/team' },
    },
    { path: 'team/users', component: UsersListingComponent, title: 'Менеджеры' },
    { path: 'team/tasks', component: TasksBoardComponent, title: 'Задачи' },
    {
        path: 'receives',
        loadComponent: () =>
            import('./modules/receives/receives-listing/receives-listing').then(
                (module) => module.ReceivesListingComponent,
            ),
        title: 'Поступления',
    },
    { path: 'settings', component: SettingsListingComponent, title: 'Настройки' },
    {
        path: 'api-keys',
        loadComponent: () =>
            import('./modules/api-keys/api-keys-listing/api-keys-listing').then(
                (module) => module.ApiKeysListingComponent,
            ),
        title: 'API-ключи',
    },
    { path: 'suppliers', component: SuppliersListingComponent, title: 'Контрагенты' },
    { path: 'content/pages', component: PagesListingComponent, title: 'Страницы' },
    { path: 'content/slides', component: SlidesListingComponent, title: 'Слайды' },
    {
        path: 'content/templates',
        loadComponent: () =>
            import('./modules/templates/templates-listing/templates-listing').then(
                (module) => module.TemplatesListingComponent,
            ),
        title: 'Шаблоны',
    },
    { path: 'orders/statuses', component: StatusesListingComponent, title: 'Статусы' },
    { path: 'orders/payments', component: PaymentsListingComponent, title: 'Способы оплаты' },
    { path: 'orders/deliveries', component: DeliveriesListingComponent, title: 'Способы доставки' },
    { path: 'logs', component: LogListingComponent, title: 'Журнал' },
    { path: 'backups', component: BackupListingComponent, title: 'Резервные копии' },
    { path: 'accounts', component: AccountsListingComponent, title: 'Клиенты' },
    {
        path: 'orders',
        loadComponent: () =>
            import('./modules/orders/orders-listing/orders-listing').then(
                (module) => module.OrdersListingComponent,
            ),
        title: 'Заказы',
    },
];
