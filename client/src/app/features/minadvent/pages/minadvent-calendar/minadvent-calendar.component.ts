import { HttpErrorResponse } from '@angular/common/http';
import { Component, HostListener, OnInit, computed, signal, ChangeDetectionStrategy } from '@angular/core';
import { FormControl, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { ActivatedRoute } from '@angular/router';
import { RoutingService } from '../../../../core/routing/services/routing.service';
import { AlertComponent } from '../../../../shared/components/alert/alert.component';
import { BadgeComponent } from '../../../../shared/components/badge/badge.component';
import { ButtonComponent } from '../../../../shared/components/button/button.component';
import { CollapsibleComponent } from '../../../../shared/components/collapsible/collapsible.component';
import { DialogComponent } from '../../../../shared/components/dialog/dialog.component';
import { H1Component } from '../../../../shared/components/h1/h1.component';
import { InputComponent } from '../../../../shared/components/input/input.component';
import { SnackbarComponent } from '../../../../shared/components/snackbar/snackbar.component';
import { TabDirective } from '../../../../shared/components/tabs/tab.directive';
import { TabsComponent } from '../../../../shared/components/tabs/tabs.component';
import { TextareaComponent } from '../../../../shared/components/textarea/textarea.component';
import { Color } from '../../../../shared/enums/color.enum';
import { MinAdventDoor } from '../../models/minadvent-calendar.model';
import { MinAdventCalendarService } from '../../services/minadvent-calendar.service';

@Component({
  selector: 'min-advent-calendar',
  templateUrl: './minadvent-calendar.component.html',
  host: { class: 'block min-h-full w-full' },
  changeDetection: ChangeDetectionStrategy.Eager,
  imports: [
    AlertComponent,
    BadgeComponent,
    ButtonComponent,
    CollapsibleComponent,
    DialogComponent,
    H1Component,
    InputComponent,
    SnackbarComponent,
    TabDirective,
    TabsComponent,
    TextareaComponent,
    ReactiveFormsModule,
  ],
})
export class MinAdventCalendarComponent implements OnInit {
  public readonly Color: typeof Color = Color;
  public readonly calendar = signal<Awaited<ReturnType<MinAdventCalendarService['getCalendar']>> | null>(null);
  public readonly closeDoorError = signal('');
  public readonly dedicationError = signal('');
  public readonly doorConflictError = signal('');
  public readonly doorDraftRevision = signal(0);
  public readonly doorText = new FormControl('', { nonNullable: true });
  public readonly emptyDoorCount = computed(
    () => this.calendar()?.doors.filter((door) => door.status === 'EMPTY').length ?? 0,
  );
  public readonly error = signal('');
  public readonly filledDoorCount = computed(
    () => this.calendar()?.doors.filter((door) => door.status === 'FILLED').length ?? 0,
  );
  public readonly form = new FormGroup({
    dedication: new FormControl('', { nonNullable: true }),
    title: new FormControl('', { nonNullable: true, validators: [Validators.required, Validators.maxLength(50)] }),
    recipientName: new FormControl('', {
      nonNullable: true,
      validators: [Validators.required, Validators.maxLength(50)],
    }),
    year: new FormControl(new Date().getFullYear(), {
      nonNullable: true,
      validators: [Validators.required, Validators.min(1), Validators.max(9999), Validators.pattern(/^\d+$/)],
    }),
  });
  public readonly isClosingDoor = signal(false);
  public readonly isLoading = signal(false);
  public readonly isRefreshingDoor = signal(false);
  public readonly isSavingDedication = signal(false);
  public readonly isSavingDoor = signal(false);
  public readonly isSavingRecipient = signal(false);
  public readonly isSavingTitle = signal(false);
  public readonly isSharing = signal(false);
  public readonly isSnackbarOpen = signal(false);
  public readonly openedDoorCount = computed(
    () => this.calendar()?.doors.filter((door) => door.status === 'OPENED').length ?? 0,
  );
  public readonly selectedDoorDay = signal<number | null>(null);
  public readonly selectedDoor = computed(() => {
    const day = this.selectedDoorDay();
    return this.calendar()?.doors.find((door) => door.day === day) ?? null;
  });
  public readonly sharedUrl = signal('');
  public readonly sharingDialogAction = signal<'publish' | 'revoke' | 'rotate' | 'archive' | 'restore' | null>(null);
  public readonly sharingError = signal('');
  public readonly snackbarMessage = signal('');

  private originalDoorText = '';

  constructor(
    private readonly route: ActivatedRoute,
    private readonly calendarService: MinAdventCalendarService,
    public readonly routingService: RoutingService,
  ) {}

  public ngOnInit(): void {
    const id = this.route.snapshot.paramMap.get('id');
    if (id) {
      void this.loadCalendar(id);
    }
  }

  @HostListener('window:beforeunload', ['$event'])
  public warnBeforeUnload(event: BeforeUnloadEvent): void {
    if (this.hasUnsavedDoorChanges() || this.hasUnsavedDedicationChanges()) {
      event.preventDefault();
    }
  }

  public canCloseDoor(door: MinAdventDoor): boolean {
    return this.calendar()?.status === 'PUBLISHED' && door.status === 'OPENED';
  }

  public canDeactivate(): boolean {
    const hasUnsavedDoorDraft = this.hasUnsavedDoorChanges();
    const hasUnsavedDedicationDraft = this.hasUnsavedDedicationChanges();
    if (!hasUnsavedDoorDraft && !hasUnsavedDedicationDraft) {
      return true;
    }
    if (hasUnsavedDoorDraft && hasUnsavedDedicationDraft) {
      return window.confirm('Ungespeicherte Türchen- und Widmungsänderungen verwerfen?');
    }
    if (hasUnsavedDoorDraft) {
      return this.confirmDiscardDoorDraft();
    }
    return window.confirm('Ungespeicherte Widmungsänderungen verwerfen?');
  }

  public async closeDoor(): Promise<void> {
    const calendar = this.calendar();
    const door = this.selectedDoor();
    if (!calendar || !door || !this.canCloseDoor(door) || this.isClosingDoor()) {
      return;
    }
    this.isClosingDoor.set(true);
    this.closeDoorError.set('');
    try {
      const result = await this.calendarService.closeDoor(calendar.id, door.day, calendar.version);
      this.calendar.set({
        ...calendar,
        doors: calendar.doors.map((item) =>
          item.day === door.day ? { ...item, status: 'FILLED', openedAt: null, reaction: null } : item,
        ),
        version: result.version,
      });
      this.syncMetadataReadOnlyState();
      this.syncDoorFormReadOnlyState();
      this.originalDoorText = door.text;
      this.showSnackbar('Türchen geschlossen. Du kannst den Inhalt jetzt bearbeiten.');
    } catch (error) {
      const code = (error as HttpErrorResponse).error?.code;
      if (code === 'VERSION_CONFLICT') {
        this.closeDoorError.set('Der Kalender wurde zwischenzeitlich geändert. Lade ihn neu und versuche es erneut.');
      } else {
        this.closeDoorError.set('Das Türchen konnte nicht geschlossen werden. Bitte versuche es erneut.');
      }
    } finally {
      this.isClosingDoor.set(false);
    }
  }

  public closeDoorDialog(): void {
    if (!this.confirmDiscardDoorDraft()) {
      return;
    }
    this.selectedDoorDay.set(null);
    this.doorConflictError.set('');
    this.closeDoorError.set('');
    this.doorText.reset('');
    this.originalDoorText = '';
    this.doorDraftRevision.update((revision) => revision + 1);
  }

  public closeSharingDialog(): void {
    if (!this.isSharing()) {
      this.sharingDialogAction.set(null);
      this.sharingError.set('');
    }
  }

  public closeSnackbar(): void {
    this.isSnackbarOpen.set(false);
    this.snackbarMessage.set('');
  }

  public confirmDiscardDoorDraft(): boolean {
    return !this.hasUnsavedDoorChanges() || window.confirm('Ungespeicherte Türchenänderungen verwerfen?');
  }

  public async confirmSharingAction(): Promise<void> {
    const calendar = this.calendar();
    const action = this.sharingDialogAction();
    if (!calendar || !action || this.isSharing()) {
      return;
    }
    this.isSharing.set(true);
    this.sharingError.set('');
    try {
      if (action === 'archive' || action === 'restore') {
        this.calendar.set(
          await this.calendarService.updateStatus(
            calendar.id,
            action === 'archive' ? 'ARCHIVED' : 'PUBLISHED',
            calendar.version,
          ),
        );
      } else {
        const response =
          action === 'rotate'
            ? await this.calendarService.rotateSharingToken(calendar.id, calendar.version)
            : await this.calendarService.updateSharing(calendar.id, action === 'publish', calendar.version);
        this.calendar.update((current) =>
          current
            ? { ...current, published: response.published, status: response.status, version: response.version }
            : current,
        );
        this.sharedUrl.set(response.sharedUrl ? new URL(response.sharedUrl, window.location.origin).toString() : '');
      }
      this.syncMetadataReadOnlyState();
      this.sharingDialogAction.set(null);
    } catch (error) {
      this.sharingError.set(
        error instanceof HttpErrorResponse && error.status === 409
          ? 'Der Kalender wurde zwischenzeitlich geändert. Lade ihn neu und versuche es erneut.'
          : this.sharingDialogAction() === 'archive' || this.sharingDialogAction() === 'restore'
            ? 'Der Kalenderstatus konnte nicht geändert werden. Bitte versuche es erneut.'
            : 'Die Freigabe konnte nicht geändert werden. Bitte versuche es erneut.',
      );
    } finally {
      this.isSharing.set(false);
    }
  }

  public async copySharedUrl(): Promise<void> {
    try {
      await navigator.clipboard.writeText(this.sharedUrl());
      this.showSnackbar('Freigabelink kopiert.');
    } catch {
      this.sharingError.set('Der Link konnte nicht kopiert werden. Markiere ihn und kopiere ihn manuell.');
    }
  }

  public getDoorAriaLabel(door: MinAdventDoor): string {
    const reactionLabel = door.reaction ? `, Empfängerreaktion ${door.reaction}` : '';
    return `Türchen ${door.day}, Status ${this.getDoorStatusLabel(door.status)}${reactionLabel}`;
  }

  public getDoorOpenedAtLabel(door: MinAdventDoor): string | null {
    if (door.status !== 'OPENED') {
      return null;
    }
    if (!door.openedAt) {
      return 'Öffnungszeitpunkt unbekannt';
    }
    return `${BERLIN_OPENED_AT_FORMATTER.format(new Date(door.openedAt))} Uhr`;
  }

  public getDoorStatusLabel(status: MinAdventDoor['status']): string {
    switch (status) {
      case 'EMPTY':
        return 'Leer';
      case 'FILLED':
        return 'Befüllt';
      case 'OPENED':
        return 'Geöffnet';
    }
  }

  public getSharingDialogMessage(): string {
    switch (this.sharingDialogAction()) {
      case 'publish':
        return 'Jede Person mit dem Freigabelink kann den Kalender ansehen und verfügbare Türchen öffnen.';
      case 'revoke':
        return 'Der aktuelle Link wird sofort ungültig. Inhalte und Türchenstatus bleiben erhalten.';
      case 'rotate':
        return 'Der bisherige Link wird sofort ungültig und durch einen neuen Link ersetzt.';
      case 'archive':
        return 'Der Kalender bleibt über denselben Link erreichbar. Empfänger können nur bereits geöffnete Türchen erneut ansehen.';
      case 'restore':
        return 'Der Kalender wird wiederhergestellt. Der bisherige Link und alle Türchenzustände bleiben erhalten.';
      default:
        return '';
    }
  }

  public getSharingDialogTitle(): string {
    switch (this.sharingDialogAction()) {
      case 'publish':
        return 'Kalender veröffentlichen?';
      case 'revoke':
        return 'Freigabe widerrufen?';
      case 'rotate':
        return 'Freigabelink erneuern?';
      case 'archive':
        return 'Kalender archivieren?';
      case 'restore':
        return 'Kalender wiederherstellen?';
      default:
        return '';
    }
  }

  public hasUnsavedDedicationChanges(): boolean {
    const calendar = this.calendar();
    return calendar !== null && this.getDedicationValue() !== calendar.dedication;
  }

  public hasUnsavedDoorChanges(): boolean {
    this.doorDraftRevision();
    return this.getDoorText() !== this.originalDoorText;
  }

  public isDedicationFormValid(): boolean {
    return [...this.form.controls.dedication.value].length <= 512;
  }

  public isDedicationSaveDisabled(): boolean {
    const calendar = this.calendar();
    return (
      !calendar ||
      calendar.status === 'ARCHIVED' ||
      !this.isDedicationFormValid() ||
      this.isSavingDedication() ||
      this.getDedicationValue() === calendar.dedication
    );
  }

  public isDoorFormValid(): boolean {
    return [...this.doorText.value].length <= 512;
  }

  public isDoorSaveDisabled(): boolean {
    return !this.hasUnsavedDoorChanges() || !this.isDoorFormValid() || this.isSavingDoor();
  }

  public isRecipientSaveDisabled(): boolean {
    const calendar = this.calendar();
    return (
      !calendar ||
      calendar.status === 'ARCHIVED' ||
      this.form.controls.recipientName.invalid ||
      this.isSavingRecipient() ||
      this.form.controls.recipientName.value === calendar.recipientName
    );
  }

  public isSelectedDoorReadOnly(): boolean {
    const door = this.selectedDoor();
    return !door || door.status === 'OPENED' || this.calendar()?.status === 'ARCHIVED';
  }

  public isTitleSaveDisabled(): boolean {
    const calendar = this.calendar();
    return (
      !calendar ||
      calendar.status === 'ARCHIVED' ||
      this.form.controls.title.invalid ||
      this.isSavingTitle() ||
      this.form.controls.title.value === calendar.title
    );
  }

  public navigateBack(): void {
    this.routingService.navigateToMinAdvent();
  }

  public openSharingDialog(action: 'publish' | 'revoke' | 'rotate' | 'archive' | 'restore'): void {
    this.sharingError.set('');
    this.sharingDialogAction.set(action);
  }

  public async reloadDoorAfterConflict(): Promise<void> {
    const calendar = this.calendar();
    const door = this.selectedDoor();
    if (!calendar || !door || this.isRefreshingDoor()) {
      return;
    }
    this.isRefreshingDoor.set(true);
    try {
      const refreshedCalendar = await this.calendarService.getCalendar(calendar.id);
      const refreshedDoor = refreshedCalendar.doors.find((item) => item.day === door.day);
      this.calendar.set(refreshedCalendar);
      this.syncMetadataReadOnlyState();
      if (!refreshedDoor) {
        this.doorConflictError.set('Das Türchen konnte nicht aktualisiert werden. Bitte lade den Kalender neu.');
        return;
      }
      this.loadDoorDraft(refreshedDoor);
      this.doorConflictError.set('');
    } catch {
      this.doorConflictError.set('Der Kalender konnte nicht aktualisiert werden. Bitte versuche es erneut.');
    } finally {
      this.isRefreshingDoor.set(false);
    }
  }

  public async saveDedication(): Promise<void> {
    const calendar = this.calendar();
    const control = this.form.controls.dedication;
    control.markAsTouched();
    if (!calendar || calendar.status === 'ARCHIVED' || !this.isDedicationFormValid()) {
      return;
    }
    if (this.getDedicationValue() === calendar.dedication) {
      return;
    }
    const dedication = this.getDedicationValue();
    this.isSavingDedication.set(true);
    this.dedicationError.set('');
    try {
      const updatedCalendar = await this.calendarService.updateCalendar(calendar.id, {
        dedication,
        expectedVersion: calendar.version,
      });
      this.calendar.set(updatedCalendar);
      if (this.getDedicationValue() === dedication) {
        control.setValue(updatedCalendar.dedication ?? '');
        control.markAsPristine();
      }
      this.syncMetadataReadOnlyState();
    } catch (error) {
      this.dedicationError.set(
        error instanceof HttpErrorResponse && error.status === 409
          ? 'Der Kalender wurde zwischenzeitlich geändert oder ist geschlossen. Lade ihn neu und versuche es erneut.'
          : error instanceof HttpErrorResponse && error.status === 400
            ? 'Die Widmung darf maximal 512 Zeichen enthalten.'
            : 'Die Widmung konnte nicht gespeichert werden. Bitte versuche es erneut.',
      );
    } finally {
      this.isSavingDedication.set(false);
    }
  }

  public async saveDoor(): Promise<void> {
    const calendar = this.calendar();
    const door = this.selectedDoor();
    if (!calendar || !door || this.isSelectedDoorReadOnly()) {
      return;
    }
    if (!this.hasUnsavedDoorChanges()) {
      return;
    }
    if (!this.isDoorFormValid()) {
      this.doorText.markAsTouched();
      return;
    }
    const text = this.getDoorText();
    this.isSavingDoor.set(true);
    try {
      const result = await this.calendarService.updateDoor(calendar.id, door.day, {
        expectedVersion: calendar.version,
        text,
      });
      const updatedDoor: MinAdventDoor = { ...door, text, status: result.status };
      this.calendar.set({
        ...calendar,
        doors: calendar.doors.map((item) => (item.day === result.day ? updatedDoor : item)),
        version: result.version,
      });
      this.syncMetadataReadOnlyState();
      this.doorConflictError.set('');
      this.originalDoorText = text;
      this.doorText.markAsPristine();
      this.doorDraftRevision.update((revision) => revision + 1);
      this.closeDoorDialog();
      this.showSnackbar('Türchen gespeichert.');
    } catch (reason) {
      this.handleDoorSaveError(reason);
    } finally {
      this.isSavingDoor.set(false);
    }
  }

  public async saveRecipient(): Promise<void> {
    const calendar = this.calendar();
    const control = this.form.controls.recipientName;
    control.markAsTouched();
    if (!calendar || calendar.status === 'ARCHIVED' || control.invalid || control.value === calendar.recipientName) {
      return;
    }
    this.isSavingRecipient.set(true);
    this.error.set('');
    try {
      this.calendar.set(
        await this.calendarService.updateCalendar(calendar.id, {
          recipientName: control.value,
          expectedVersion: calendar.version,
        }),
      );
      this.syncMetadataReadOnlyState();
    } catch {
      this.error.set('Der Empfängername konnte nicht gespeichert werden. Bitte lade den Kalender neu.');
    } finally {
      this.isSavingRecipient.set(false);
    }
  }

  public async saveTitle(): Promise<void> {
    const calendar = this.calendar();
    const control = this.form.controls.title;
    control.markAsTouched();
    if (!calendar || calendar.status === 'ARCHIVED' || control.invalid || control.value === calendar.title) {
      return;
    }
    this.isSavingTitle.set(true);
    this.error.set('');
    try {
      this.calendar.set(
        await this.calendarService.updateCalendar(calendar.id, {
          title: control.value,
          expectedVersion: calendar.version,
        }),
      );
      this.syncMetadataReadOnlyState();
    } catch {
      this.error.set('Der Titel konnte nicht gespeichert werden. Bitte lade den Kalender neu.');
    } finally {
      this.isSavingTitle.set(false);
    }
  }

  public selectDoor(door: MinAdventDoor): void {
    if (this.hasUnsavedDoorChanges() && !this.confirmDiscardDoorDraft()) {
      return;
    }
    this.doorConflictError.set('');
    this.closeDoorError.set('');
    this.loadDoorDraft(door);
  }

  public async shareCalendar(): Promise<void> {
    if (!navigator.share) {
      await this.copySharedUrl();
      return;
    }
    try {
      await navigator.share({ title: 'Adventskalender', url: this.sharedUrl() });
    } catch (error) {
      if (!(error instanceof DOMException && error.name === 'AbortError')) {
        this.sharingError.set('Der Kalender konnte nicht geteilt werden.');
      }
    }
  }

  public updateDoorField(): void {
    this.onDoorDraftChanged();
  }

  private getDedicationValue(): string | null {
    const dedication = this.form.controls.dedication.value;
    return dedication.trim().length === 0 ? null : dedication;
  }

  private getDoorText(): string {
    return this.doorText.value.trim().length === 0 ? '' : this.doorText.value;
  }

  private handleDoorSaveError(reason: unknown): void {
    const error = reason as HttpErrorResponse;
    const code = error.error?.code;
    const isConflict = error.status === 409 && ['VERSION_CONFLICT', 'CALENDAR_ARCHIVED', 'DOOR_OPENED'].includes(code);

    if (error.status === 409 && code === 'VERSION_CONFLICT') {
      this.doorConflictError.set(
        'Der Kalender wurde geändert. Aktualisiere das Türchen, um den aktuellen Stand zu laden.',
      );
      return;
    }

    this.showSnackbar(
      isConflict
        ? 'Das Türchen konnte wegen einer Kalenderänderung nicht gespeichert werden. Bitte lade den Kalender neu.'
        : 'Das Türchen konnte nicht gespeichert werden. Bitte versuche es erneut.',
    );
  }

  private async loadCalendar(id: string): Promise<void> {
    this.isLoading.set(true);
    try {
      const calendar = await this.calendarService.getCalendar(id);
      this.calendar.set(calendar);
      this.syncMetadataReadOnlyState();
      this.form.controls.title.setValue(calendar.title);
      this.form.controls.recipientName.setValue(calendar.recipientName);
      this.form.controls.dedication.setValue(calendar.dedication ?? '');
      this.form.controls.year.setValue(calendar.year);
      if (calendar.status !== 'DRAFT') {
        try {
          const sharing = await this.calendarService.getSharing(id);
          this.sharedUrl.set(sharing.sharedUrl ? new URL(sharing.sharedUrl, window.location.origin).toString() : '');
        } catch {
          this.sharingError.set('Der Freigabelink konnte nicht geladen werden.');
        }
      }
    } catch {
      this.error.set('Der Kalender konnte nicht geladen werden.');
    } finally {
      this.isLoading.set(false);
    }
  }

  private loadDoorDraft(door: MinAdventDoor): void {
    this.selectedDoorDay.set(door.day);
    this.originalDoorText = door.text;
    this.doorText.setValue(door.text, { emitEvent: false });
    this.syncDoorFormReadOnlyState();
    this.doorText.markAsPristine();
    this.doorDraftRevision.update((revision) => revision + 1);
  }

  private onDoorDraftChanged(): void {
    this.doorDraftRevision.update((revision) => revision + 1);
  }

  private showSnackbar(message: string): void {
    this.snackbarMessage.set(message);
    this.isSnackbarOpen.set(true);
  }

  private syncDoorFormReadOnlyState(): void {
    if (this.isSelectedDoorReadOnly()) {
      this.doorText.disable({ emitEvent: false });
    } else {
      this.doorText.enable({ emitEvent: false });
    }
  }

  private syncMetadataReadOnlyState(): void {
    const controls = [this.form.controls.title, this.form.controls.recipientName, this.form.controls.dedication];
    for (const control of controls) {
      if (this.calendar()?.status === 'ARCHIVED') {
        control.disable({ emitEvent: false });
      } else {
        control.enable({ emitEvent: false });
      }
    }
  }
}

const BERLIN_OPENED_AT_FORMATTER = new Intl.DateTimeFormat('de-DE', {
  timeZone: 'Europe/Berlin',
  year: 'numeric',
  month: '2-digit',
  day: '2-digit',
  hour: '2-digit',
  minute: '2-digit',
  hourCycle: 'h23',
});
