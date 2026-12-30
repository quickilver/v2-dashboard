import { ChangeDetectionStrategy, Component, input, model } from '@angular/core';
import { InputFieldComponent } from '../input-field/input-field';

@Component({
    selector: 'app-seo-fields',
    standalone: true,
    imports: [InputFieldComponent],
    templateUrl: './seo-fields.html',
    styleUrl: './seo-fields.scss',
    changeDetection: ChangeDetectionStrategy.OnPush,
})
export class SeoFieldsComponent {
    readonly seoTitle = model<string>('');
    readonly seoDescription = model<string>('');
    readonly seoKeywords = model<string>('');
    readonly disabled = input<boolean>(false);
}
