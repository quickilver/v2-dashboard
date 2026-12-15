import { ChangeDetectionStrategy, Component, computed, input, output } from '@angular/core';
import { IconComponent } from '../../icon/icon';

@Component({
    selector: 'app-file-manager-address',
    standalone: true,
    imports: [IconComponent],
    templateUrl: './file-manager-address.html',
    styleUrl: './file-manager-address.scss',
    changeDetection: ChangeDetectionStrategy.OnPush,
})
export class FileManagerAddressComponent {
    readonly rootPath = input<string>('');
    readonly path = input<string>('');
    readonly navigate = output<string>();

    readonly segments = computed<string[]>(() => {
        const path: string = this.path();
        const root: string = this.rootPath();
        const relative: string =
            path === root
                ? ''
                : root && path.startsWith(root + '/')
                  ? path.slice(root.length + 1)
                  : path;
        return relative.split('/').filter(Boolean);
    });

    segmentPath(index: number): string {
        return [this.rootPath(), ...this.segments().slice(0, index + 1)].filter(Boolean).join('/');
    }
}
