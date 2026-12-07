import { provideZonelessChangeDetection } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { Color } from '../../enums/color.enum';
import { CardComponent } from './card.component';

describe('CardComponent', () => {
  let component: CardComponent;
  let fixture: ComponentFixture<CardComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [CardComponent],
      providers: [provideZonelessChangeDetection()],
    }).compileComponents();

    fixture = TestBed.createComponent(CardComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });

  it('should use the selected background color', () => {
    fixture.componentRef.setInput('backgroundColor', Color.Red);
    fixture.detectChanges();

    const card: HTMLDivElement = fixture.nativeElement.querySelector('div');

    expect(card.classList.contains('bg-red-100')).toBe(true);
    expect(card.classList.contains('bg-white')).toBe(false);
  });
});
