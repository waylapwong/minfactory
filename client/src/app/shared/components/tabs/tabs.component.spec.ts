import { Component, provideZonelessChangeDetection, ChangeDetectionStrategy } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { TabDirective } from './tab.directive';
import { TabsComponent } from './tabs.component';

@Component({
  imports: [TabDirective, TabsComponent],
  changeDetection: ChangeDetectionStrategy.Eager,
  template: `
    <ng-template #profileLabel><strong>Profile brand</strong></ng-template>
    <min-tabs ariaLabel="Account sections">
      <ng-template minTab label="Profile" [labelTemplate]="profileLabel">
        <button type="button" (click)="counter = counter + 1">Count: {{ counter }}</button>
      </ng-template>
      <ng-template minTab label="Disabled" [disabled]="true">Disabled content</ng-template>
      <ng-template minTab label="Security" icon="🔒">Security content</ng-template>
    </min-tabs>
  `,
})
class TabsTestHostComponent {
  public counter: number = 0;
}

@Component({
  imports: [TabDirective, TabsComponent],
  changeDetection: ChangeDetectionStrategy.Eager,
  template: `
    <min-tabs>
      <ng-template minTab label="Disabled one" [disabled]="true">First content</ng-template>
      <ng-template minTab label="Disabled two" [disabled]="true">Second content</ng-template>
    </min-tabs>
  `,
})
class AllTabsDisabledTestHostComponent {}

describe('TabsComponent', () => {
  let fixture: ComponentFixture<TabsTestHostComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [TabsTestHostComponent],
      providers: [provideZonelessChangeDetection()],
    }).compileComponents();

    fixture = TestBed.createComponent(TabsTestHostComponent);
    fixture.detectChanges();
  });

  it('should select the first enabled tab and expose tab accessibility relationships', () => {
    const tabButtons: NodeListOf<HTMLButtonElement> = fixture.nativeElement.querySelectorAll('[role="tab"]');
    const panels: NodeListOf<HTMLElement> = fixture.nativeElement.querySelectorAll('[role="tabpanel"]');
    const tablist: HTMLElement = fixture.nativeElement.querySelector('[role="tablist"]');

    expect(tablist.getAttribute('aria-label')).toBe('Account sections');
    expect(tabButtons[0].getAttribute('aria-selected')).toBe('true');
    expect(tabButtons[1].disabled).toBe(true);
    expect(tabButtons[2].getAttribute('aria-selected')).toBe('false');
    expect(tabButtons[0].getAttribute('aria-label')).toBe('Profile');
    expect(tabButtons[0].textContent).toContain('Profile brand');
    expect(tabButtons[2].textContent).toContain('🔒');
    expect(tabButtons[0].classList.contains('rounded-t-lg')).toBe(true);
    expect(tabButtons[0].classList.contains('border-b-0')).toBe(true);
    expect(tabButtons[0].classList.contains('bg-gray-100')).toBe(true);
    expect(tabButtons[2].classList.contains('border-b-0')).toBe(false);
    expect(tabButtons[2].classList.contains('bg-gray-300')).toBe(true);
    expect(tabButtons[0].getAttribute('aria-controls')).toBe(panels[0].id);
    expect(panels[0].getAttribute('aria-labelledby')).toBe(tabButtons[0].id);
    expect(panels[0].hidden).toBe(false);
    expect(panels[1].hidden).toBe(true);
  });

  it('should retain inactive panel content and its state when changing tabs', () => {
    const tabButtons: NodeListOf<HTMLButtonElement> = fixture.nativeElement.querySelectorAll('[role="tab"]');

    fixture.nativeElement.querySelector('[role="tabpanel"] button').click();
    fixture.detectChanges();
    expect(fixture.nativeElement.querySelector('[role="tabpanel"] button').textContent).toContain('Count: 1');

    tabButtons[2].click();
    fixture.detectChanges();
    expect(fixture.nativeElement.querySelectorAll('[role="tabpanel"]')[0].hidden).toBe(true);
    expect(fixture.nativeElement.querySelectorAll('[role="tabpanel"]')[0].textContent).toContain('Count: 1');

    tabButtons[0].click();
    fixture.detectChanges();
    expect(fixture.nativeElement.querySelectorAll('[role="tabpanel"]')[0].textContent).toContain('Count: 1');
  });

  it('should move focus and selection with arrow keys while skipping disabled tabs', () => {
    const tabButtons: NodeListOf<HTMLButtonElement> = fixture.nativeElement.querySelectorAll('[role="tab"]');

    tabButtons[0].focus();
    tabButtons[0].dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowRight', bubbles: true }));
    fixture.detectChanges();

    expect(tabButtons[2].getAttribute('aria-selected')).toBe('true');
    expect(document.activeElement).toBe(tabButtons[2]);

    tabButtons[2].dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowRight', bubbles: true }));
    fixture.detectChanges();

    expect(tabButtons[0].getAttribute('aria-selected')).toBe('true');
    expect(document.activeElement).toBe(tabButtons[0]);

    tabButtons[0].dispatchEvent(new KeyboardEvent('keydown', { key: 'End', bubbles: true }));
    fixture.detectChanges();

    expect(tabButtons[2].getAttribute('aria-selected')).toBe('true');
    expect(document.activeElement).toBe(tabButtons[2]);

    tabButtons[2].dispatchEvent(new KeyboardEvent('keydown', { key: 'Home', bubbles: true }));
    fixture.detectChanges();

    expect(tabButtons[0].getAttribute('aria-selected')).toBe('true');
    expect(document.activeElement).toBe(tabButtons[0]);
  });

  it('should leave all panels hidden when every tab is disabled', () => {
    const disabledFixture: ComponentFixture<AllTabsDisabledTestHostComponent> = TestBed.createComponent(
      AllTabsDisabledTestHostComponent,
    );
    disabledFixture.detectChanges();

    const tabButtons: NodeListOf<HTMLButtonElement> = disabledFixture.nativeElement.querySelectorAll('[role="tab"]');
    const panels: NodeListOf<HTMLElement> = disabledFixture.nativeElement.querySelectorAll('[role="tabpanel"]');

    expect(Array.from(tabButtons).every((tab: HTMLButtonElement) => tab.disabled)).toBe(true);
    expect(Array.from(panels).every((panel: HTMLElement) => panel.hidden)).toBe(true);
    disabledFixture.destroy();
  });
});
