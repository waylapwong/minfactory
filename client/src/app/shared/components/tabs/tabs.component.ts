import { NgTemplateOutlet } from '@angular/common';
import {
  Component,
  InputSignal,
  Signal,
  computed,
  contentChildren,
  input,
  signal,
  ChangeDetectionStrategy,
} from '@angular/core';
import { TabDirective } from './tab.directive';

@Component({
  selector: 'min-tabs',
  imports: [NgTemplateOutlet],
  changeDetection: ChangeDetectionStrategy.Eager,
  templateUrl: './tabs.component.html',
})
export class TabsComponent {
  private static nextId: number = 0;
  private readonly activeIndex = signal<number>(-1);
  private readonly instanceId: number = TabsComponent.nextId++;

  public readonly ariaLabel: InputSignal<string> = input<string>('Tabs');
  public readonly tabItems: Signal<readonly TabDirective[]> = contentChildren(TabDirective);
  public readonly selectedIndex: Signal<number> = computed(() => {
    const tabs: readonly TabDirective[] = this.tabItems();
    const activeIndex: number = this.activeIndex();

    if (activeIndex >= 0 && activeIndex < tabs.length && !tabs[activeIndex]?.disabled()) {
      return activeIndex;
    }

    return tabs.findIndex((tab: TabDirective) => !tab.disabled());
  });

  public getTabId(index: number): string {
    return `min-tabs-${this.instanceId}-tab-${index}`;
  }

  public getPanelId(index: number): string {
    return `min-tabs-${this.instanceId}-panel-${index}`;
  }

  public selectTab(index: number): void {
    const tab: TabDirective | undefined = this.tabItems()[index];

    if (tab && !tab.disabled()) {
      this.activeIndex.set(index);
    }
  }

  public handleKeydown(event: KeyboardEvent, index: number): void {
    const tabs: readonly TabDirective[] = this.tabItems();
    let targetIndex: number;

    switch (event.key) {
      case 'ArrowRight':
        targetIndex = this.findEnabledTab(index, 1);
        break;
      case 'ArrowLeft':
        targetIndex = this.findEnabledTab(index, -1);
        break;
      case 'Home':
        targetIndex = tabs.findIndex((tab: TabDirective) => !tab.disabled());
        break;
      case 'End':
        targetIndex = this.findLastEnabledTab();
        break;
      default:
        return;
    }

    if (targetIndex < 0) {
      return;
    }

    event.preventDefault();
    this.selectTab(targetIndex);
    const tabButtons: NodeListOf<HTMLButtonElement> | undefined = (
      event.currentTarget as HTMLButtonElement
    ).parentElement?.querySelectorAll<HTMLButtonElement>('button[role="tab"]');
    tabButtons?.item(targetIndex).focus();
  }

  private findEnabledTab(index: number, direction: 1 | -1): number {
    const tabs: readonly TabDirective[] = this.tabItems();

    for (let offset: number = 1; offset <= tabs.length; offset++) {
      const targetIndex: number = (index + direction * offset + tabs.length) % tabs.length;

      if (!tabs[targetIndex]?.disabled()) {
        return targetIndex;
      }
    }

    return -1;
  }

  private findLastEnabledTab(): number {
    const tabs: readonly TabDirective[] = this.tabItems();

    for (let index: number = tabs.length - 1; index >= 0; index--) {
      if (!tabs[index]?.disabled()) {
        return index;
      }
    }

    return -1;
  }
}
