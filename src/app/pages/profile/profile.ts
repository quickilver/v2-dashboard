import {
    ChangeDetectionStrategy,
    Component,
    inject,
    OnInit,
    signal,
    viewChild,
} from '@angular/core';
import { IconComponent } from '../../components/icon/icon';
import { UserInfoComponent } from '../../components/user-info/user-info';
import { AuthService } from '../../services/auth.service';
import { NotificationService } from '../../services/notification.service';
import { User2faComponent } from '../../components/user-2fa/user-2fa';
import { UserFormComponent } from '../../components/user-form/user-form';

@Component({
    selector: 'app-profile',
    imports: [IconComponent, UserInfoComponent, UserFormComponent, User2faComponent],
    templateUrl: './profile.html',
    styleUrl: './profile.scss',
    changeDetection: ChangeDetectionStrategy.OnPush,
})
export class ProfileComponent implements OnInit {
    protected readonly authService = inject(AuthService);
    private readonly notifications = inject(NotificationService);

    protected readonly loading = signal<boolean>(true);
    protected readonly userForm = viewChild(UserFormComponent);
    protected readonly passwordOpen = signal<boolean>(false);
    protected readonly ready = signal<boolean>(false);

    ngOnInit(): void {
        void this.load();
    }

    protected async load(): Promise<void> {
        this.loading.set(true);

        try {
            await this.authService.loadProfile();
            this.ready.set(true);
        } catch {
            if (this.authService.isAuthenticated()) {
                this.notifications.error('Не удалось загрузить профиль');
            }
        } finally {
            this.loading.set(false);
        }
    }
}
