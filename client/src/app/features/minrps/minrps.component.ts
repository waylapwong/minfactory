import { Component, OnDestroy, OnInit } from '@angular/core';
import { RouterOutlet } from '@angular/router';
import { ContextService } from '../../core/context/services/context.service';
import { AppName } from '../../shared/enums/app-name.enum';
import { MinRpsGameService } from './services/minrps-game.service';

@Component({
  selector: 'min-rps',
  templateUrl: './minrps.component.html',
  styleUrls: ['./minrps.component.scss'],
  host: { class: 'block h-full' },
  imports: [RouterOutlet],
})
export class MinRpsComponent implements OnInit, OnDestroy {
  constructor(
    private readonly contextService: ContextService,
    private readonly gameService: MinRpsGameService,
  ) {}

  public ngOnInit(): void {
    this.contextService.app.set(AppName.MinRps);
  }

  public ngOnDestroy(): void {
    this.gameService.reset();
  }
}
