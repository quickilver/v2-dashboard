export interface QuickAction {
    title: string;
    icon: string;
    key: string;
    run: () => void;
}
