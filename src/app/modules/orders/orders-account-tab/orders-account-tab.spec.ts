import { TestBed } from '@angular/core/testing';
import { By } from '@angular/platform-browser';
import { PhoneHelper } from '../../../helpers/phone.helper';
import type { AccountModel } from '../../../models/account.model';
import { AccountService } from '../../../services/account.service';
import { AutocompleteAccountsFieldComponent } from '../../../components/fields/autocomplete-accounts-field/autocomplete-accounts-field';
import { OrdersAccountTabComponent } from './orders-account-tab';

describe('Order customer selection', () => {
    it('sets the customer and fills only empty contact fields', () => {
        TestBed.configureTestingModule({
            providers: [{ provide: AccountService, useValue: {} }],
        });

        const fixture = TestBed.createComponent(OrdersAccountTabComponent);
        const tab: OrdersAccountTabComponent = fixture.componentInstance;
        tab.contactLastName.set('Фамилия для заказа');
        tab.contactEmail.set('order@example.com');
        tab.contactFirstName.set('   ');
        fixture.detectChanges();

        const autocomplete: AutocompleteAccountsFieldComponent = fixture.debugElement.query(
            By.directive(AutocompleteAccountsFieldComponent),
        ).componentInstance;
        const account: AccountModel = {
            id: 1,
            guid: null,
            phone: 9991234567,
            email: 'account@example.com',
            first_name: 'Иван',
            last_name: 'Иванов',
            middle_name: 'Иванович',
            is_blocked: false,
            created_at: '',
            updated_at: '',
        };
        autocomplete.selectItem(account);

        expect(tab.selectedAccount()).toBe(account);
        expect(tab.contactFirstName()).toBe('Иван');
        expect(tab.contactMiddleName()).toBe('Иванович');
        expect(tab.contactPhone()).toBe(PhoneHelper.format(9991234567));
        expect(tab.contactLastName()).toBe('Фамилия для заказа');
        expect(tab.contactEmail()).toBe('order@example.com');

        autocomplete.clearSelection();
        expect(tab.selectedAccount()).toBeNull();
        expect(tab.contactFirstName()).toBe('Иван');
    });
});
