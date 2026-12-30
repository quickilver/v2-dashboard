export interface ProfileUpdateModel {
    name: string;
    email: string;
    current_password?: string;
    password?: string;
    password_confirmation?: string;
}
