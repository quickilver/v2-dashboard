import type { TagModelType } from './tag-model-type.model';

export interface TagModel {
    id: number;
    title: string;
    slug: string;
    model_type: TagModelType;
}
