import { Component, Signal, computed, ChangeDetectionStrategy } from '@angular/core';
import { RoutingService } from '../../../../core/routing/services/routing.service';
import { BadgeComponent } from '../../../../shared/components/badge/badge.component';
import { CardButtonComponent } from '../../../../shared/components/card-button/card-button.component';
import { H2Component } from '../../../../shared/components/h2/h2.component';
import { LogoComponent } from '../../../../shared/components/logo/logo.component';
import { TabDirective } from '../../../../shared/components/tabs/tab.directive';
import { TabsComponent } from '../../../../shared/components/tabs/tabs.component';
import { Color } from '../../../../shared/enums/color.enum';
import { MinFactoryRole } from '../../../../shared/enums/minfactory-role.enum';
import { MinFactoryUserService } from '../../services/minfactory-user.service';

@Component({
  selector: 'minfactory-apps',
  templateUrl: './minfactory-apps.component.html',
  styleUrls: ['./minfactory-apps.component.scss'],
  host: { class: 'block h-full w-full' },
  changeDetection: ChangeDetectionStrategy.Eager,
  imports: [BadgeComponent, CardButtonComponent, H2Component, LogoComponent, TabDirective, TabsComponent],
})
export class MinFactoryAppsComponent {
  public readonly Color: typeof Color = Color;
  public readonly isMinPokerAccessible: Signal<boolean> = computed(
    () => this.userService.profileViewModel()?.role === MinFactoryRole.Admin,
  );
  public readonly isMinAdventAccessible: Signal<boolean> = computed(
    () => this.userService.profileViewModel()?.role === MinFactoryRole.Admin,
  );

  constructor(
    public readonly routingService: RoutingService,
    private readonly userService: MinFactoryUserService,
  ) {}
}
