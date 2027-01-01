import { Injectable, signal } from '@angular/core';
import { Subject } from 'rxjs';
import { QuickAction } from '../models/quick-action.model';

@Injectable({ providedIn: 'root' })
export class QuickActionsService {
    readonly actions = signal<QuickAction[]>([]);
    readonly creationClosed = new Subject<string>();
}
