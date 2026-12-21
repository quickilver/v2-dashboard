import type { SortState } from '../listing/sort-state.model';

export interface InstallationComplexIndexParams {
    page: number;
    per_page: number;
    query: string;
    sort: SortState['key'];
    direction: SortState['direction'];
}
