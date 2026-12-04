import { provideZonelessChangeDetection } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { CardButtonComponent } from './card-button.component';

describe('CardButtonComponent', () => {
  let component: CardButtonComponent;
  let fixture: ComponentFixture<CardButtonComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [CardButtonComponent],
      providers: [provideZonelessChangeDetection()],
    }).compileComponents();

    fixture = TestBed.createComponent(CardButtonComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });

  it('exposes an accessible selected state', () => {
    fixture.componentRef.setInput('ariaLabel', 'Reaktion ❤️');
    fixture.componentRef.setInput('ariaPressed', true);
    fixture.detectChanges();

    const button: HTMLButtonElement = fixture.nativeElement.querySelector('button');

    expect(button.getAttribute('aria-label')).toBe('Reaktion ❤️');
    expect(button.getAttribute('aria-pressed')).toBe('true');
    expect(button.classList).toContain('border-blue-700');
    expect(button.classList).toContain('bg-blue-100');
  });
});
