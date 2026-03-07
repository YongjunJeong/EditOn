export interface SelectedElement {
    selector: string;
    tagName: string;
    styles: Record<string, any>;
    hierarchy?: Array<{ tagName: string; selector: string }>;
    interactions?: Record<string, string>;
}
