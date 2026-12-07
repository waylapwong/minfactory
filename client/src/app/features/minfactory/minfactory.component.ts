import { Component, OnInit, ChangeDetectionStrategy } from '@angular/core';
import { RouterOutlet } from '@angular/router';
import { ContextService } from '../../core/context/services/context.service';
import { AppName } from '../../shared/enums/app-name.enum';

@Component({
  selector: 'min-factory',
  templateUrl: './minfactory.component.html',
  styleUrls: ['./minfactory.component.scss'],
  host: { class: 'block h-full w-full' },
  changeDetection: ChangeDetectionStrategy.Eager,
  imports: [RouterOutlet],
})
export class MinFactoryComponent implements OnInit {
  constructor(private readonly contextService: ContextService) {}

  public ngOnInit(): void {
    this.contextService.app.set(AppName.MinFactory);
  }
}
