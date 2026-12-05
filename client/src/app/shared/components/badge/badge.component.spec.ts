import { provideZonelessChangeDetection } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { Color } from '../../enums/color.enum';
import { BadgeComponent } from './badge.component';

describe('BadgeComponent', () => {
  let component: BadgeComponent;
  let fixture: ComponentFixture<BadgeComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [BadgeComponent],
      providers: [provideZonelessChangeDetection()],
    }).compileComponents();

    fixture = TestBed.createComponent(BadgeComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });

  it('uses accessible foreground colors for badge variants', () => {
    const variants: [Color, string][] = [
      [Color.Blue, 'text-blue-700'],
      [Color.Gray, 'text-gray-700'],
      [Color.Green, 'text-green-700'],
      [Color.Red, 'text-red-700'],
      [Color.Yellow, 'text-yellow-900'],
    ];

    for (const [color, foregroundClass] of variants) {
      fixture.componentRef.setInput('color', color);
      fixture.detectChanges();

      const badge: HTMLElement = fixture.nativeElement.querySelector('span');
      expect(badge.classList).toContain(foregroundClass);
    }
  });
});
