import { ChangeDetectionStrategy, Component, computed, inject, input } from '@angular/core';
import { AuthService } from '../../services/auth.service';
import { IconComponent } from '../icon/icon';

@Component({
    selector: 'app-user-info',
    standalone: true,
    imports: [IconComponent],
    templateUrl: './user-info.html',
    styleUrl: './user-info.scss',
    changeDetection: ChangeDetectionStrategy.OnPush,
})
export class UserInfoComponent {
    readonly compact = input<boolean>(false);
    protected readonly authService = inject(AuthService);

    protected readonly initials = computed(() =>
        (this.authService.user()?.name ?? '')
            .trim()
            .split(/\s+/)
            .slice(0, 2)
            .map((word) => Array.from(word)[0] ?? '')
            .join('')
            .toLocaleUpperCase(),
    );

    protected handleLogout(): void {
        this.authService.logout();
    }
}
