import { provideZonelessChangeDetection } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { MINRPS_GAME_SERVICE_MOCK } from './mocks/minrps-game.service.mock';
import { MinRpsGameService } from './services/minrps-game.service';
import { MinRpsComponent } from './minrps.component';

describe('MinRpsComponent', () => {
  let component: MinRpsComponent;
  let fixture: ComponentFixture<MinRpsComponent>;

  beforeEach(async () => {
    MINRPS_GAME_SERVICE_MOCK.reset.mockClear();
    await TestBed.configureTestingModule({
      imports: [MinRpsComponent],
      providers: [provideZonelessChangeDetection(), { provide: MinRpsGameService, useValue: MINRPS_GAME_SERVICE_MOCK }],
    }).compileComponents();

    fixture = TestBed.createComponent(MinRpsComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });

  it('should reset overview state when the feature is destroyed', () => {
    fixture.destroy();

    expect(MINRPS_GAME_SERVICE_MOCK.reset).toHaveBeenCalled();
  });
});
