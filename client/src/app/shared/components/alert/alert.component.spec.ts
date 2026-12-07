import { Component, provideZonelessChangeDetection, signal, ChangeDetectionStrategy } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { AlertComponent } from './alert.component';

@Component({
  imports: [AlertComponent],
  changeDetection: ChangeDetectionStrategy.Eager,
  template: `
    <min-alert [variant]="variant()" [title]="title()">
      <p>Additional information</p>
      <a href="/help">Get help</a>
      <button type="button">Retry</button>
    </min-alert>
  `,
})
class AlertTestHostComponent {
  public title = signal<string | undefined>('Notice');
  public variant = signal<'info' | 'success' | 'warning' | 'error'>('info');
}

describe('AlertComponent', () => {
  let fixture: ComponentFixture<AlertTestHostComponent>;
  let host: AlertTestHostComponent;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [AlertTestHostComponent],
      providers: [provideZonelessChangeDetection()],
    }).compileComponents();

    fixture = TestBed.createComponent(AlertTestHostComponent);
    host = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should render the info variant by default with a polite status role', () => {
    const alert: HTMLElement = fixture.nativeElement.querySelector('min-alert > div');

    expect(alert.getAttribute('role')).toBe('status');
    expect(alert.classList).toContain('bg-blue-50');
    expect(alert.classList).toContain('border-4');
    expect(alert.querySelector('svg')?.getAttribute('aria-hidden')).toBe('true');
  });

  it('should use distinct styling and urgency semantics for each variant', () => {
    const variants: {
      name: 'info' | 'success' | 'warning' | 'error';
      backgroundClass: string;
      role: string;
    }[] = [
      { name: 'info', backgroundClass: 'bg-blue-50', role: 'status' },
      { name: 'success', backgroundClass: 'bg-green-50', role: 'status' },
      { name: 'warning', backgroundClass: 'bg-amber-50', role: 'status' },
      { name: 'error', backgroundClass: 'bg-red-50', role: 'alert' },
    ];
    const icons = new Set<string>();

    for (const variant of variants) {
      host.variant.set(variant.name);
      fixture.detectChanges();

      const alert: HTMLElement = fixture.nativeElement.querySelector('min-alert > div');
      const icon: SVGElement | null = alert.querySelector('svg');

      expect(alert.classList).toContain(variant.backgroundClass);
      expect(alert.getAttribute('role')).toBe(variant.role);
      expect(icon).not.toBeNull();
      icons.add(icon?.innerHTML ?? '');
    }

    expect(icons.size).toBe(variants.length);
  });

  it('should render an optional title and project arbitrary interactive content', () => {
    let alert: HTMLElement = fixture.nativeElement.querySelector('min-alert > div');

    expect(alert.textContent).toContain('Notice');
    expect(alert.querySelector('a')?.textContent).toContain('Get help');
    expect(alert.querySelector('button')?.textContent).toContain('Retry');

    host.title.set(undefined);
    fixture.detectChanges();
    alert = fixture.nativeElement.querySelector('min-alert > div');

    expect(alert.querySelector('p.font-bold')).toBeNull();
    expect(alert.textContent).toContain('Additional information');
  });

  it('should not render a close control', () => {
    const alert: HTMLElement = fixture.nativeElement.querySelector('min-alert > div');

    expect(alert.querySelectorAll('button')).toHaveLength(1);
    expect(alert.querySelector('button')?.textContent).toContain('Retry');
  });
});
