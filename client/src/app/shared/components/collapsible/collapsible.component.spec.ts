import { Component, provideZonelessChangeDetection, ChangeDetectionStrategy } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { Color } from '../../enums/color.enum';
import { CollapsibleComponent } from './collapsible.component';

@Component({
  template: `
    <min-collapsible [backgroundColor]="backgroundColor">
      <span collapsible-title>Gefahrenzone</span>
      <button type="button">Account löschen</button>
    </min-collapsible>
  `,
  changeDetection: ChangeDetectionStrategy.Eager,
  imports: [CollapsibleComponent],
})
class CollapsibleTestHostComponent {}

describe('CollapsibleComponent', () => {
  let fixture: ComponentFixture<CollapsibleTestHostComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [CollapsibleTestHostComponent],
      providers: [provideZonelessChangeDetection()],
    }).compileComponents();

    fixture = TestBed.createComponent(CollapsibleTestHostComponent);
    fixture.detectChanges();
  });

  it('should render a closed native disclosure with a keyboard-focusable summary and projected content', () => {
    const details: HTMLDetailsElement = fixture.nativeElement.querySelector('details');
    const summary: HTMLElement = fixture.nativeElement.querySelector('summary');

    expect(details.open).toBeFalse();
    expect(summary.textContent).toContain('Gefahrenzone');
    expect(summary.tabIndex).toBe(0);
    expect(details.querySelector('button')?.textContent).toContain('Account löschen');
  });

  it('should toggle the projected content when the summary is activated', () => {
    const details: HTMLDetailsElement = fixture.nativeElement.querySelector('details');
    const summary: HTMLElement = fixture.nativeElement.querySelector('summary');

    summary.click();
    expect(details.open).toBeTrue();

    summary.click();
    expect(details.open).toBeFalse();
  });

  it('should apply each supported background color', () => {
    const testCases: [Color.Blue | Color.Green | Color.Red | Color.White | Color.Yellow, string][] = [
      [Color.White, 'bg-white'],
      [Color.Blue, 'bg-blue-100'],
      [Color.Red, 'bg-red-100'],
      [Color.Yellow, 'bg-yellow-100'],
      [Color.Green, 'bg-green-100'],
    ];

    for (const [backgroundColor, expectedClass] of testCases) {
      const colorFixture: ComponentFixture<CollapsibleComponent> = TestBed.createComponent(CollapsibleComponent);
      colorFixture.componentRef.setInput('backgroundColor', backgroundColor);
      colorFixture.detectChanges();

      const card: HTMLDivElement = colorFixture.nativeElement.querySelector('min-card > div');
      expect(card.classList.contains(expectedClass)).toBeTrue();
      colorFixture.destroy();
    }
  });
});
