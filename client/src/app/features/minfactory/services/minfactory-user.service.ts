import { Injectable, Signal, WritableSignal, computed, signal } from '@angular/core';
import { MinFactoryUserDto } from '../../../core/generated';
import { MinFactoryDtoMapper } from '../mapper/minfactory-dto.mapper';
import { MinFactoryViewmodelMapper } from '../mapper/minfactory-viewmodel.mapper';
import { MinFactoryUser } from '../models/domains/minfactory-user';
import { MinFactoryProfileViewModel } from '../models/viewmodels/minfactory-profile.viewmodel';
import { MinFactoryUserRepository } from '../repositories/minfactory-user.repository';

@Injectable({
  providedIn: 'root',
})
export class MinFactoryUserService {
  public readonly profileViewModel: Signal<MinFactoryProfileViewModel | null> = computed(() => {
    const user: MinFactoryUser | null = this.cachedUser();
    return user ? MinFactoryViewmodelMapper.domainToProfileViewModel(user) : null;
  });

  private readonly cachedUser: WritableSignal<MinFactoryUser | null> = signal(null);

  private profileLoadPromise: Promise<void> | null = null;
  private profileLoadVersion: number = 0;

  constructor(private readonly userRepository: MinFactoryUserRepository) {}

  public clearUserCache(): void {
    this.profileLoadVersion += 1;
    this.cachedUser.set(null);
    this.profileLoadPromise = null;
  }

  public async ensureProfileLoaded(): Promise<void> {
    if (this.cachedUser()) {
      return;
    }

    if (!this.profileLoadPromise) {
      const profileLoadPromise: Promise<void> = this.loadProfile().finally(() => {
        if (this.profileLoadPromise === profileLoadPromise) {
          this.profileLoadPromise = null;
        }
      });
      this.profileLoadPromise = profileLoadPromise;
    }

    await this.profileLoadPromise;
  }

  public async loadProfile(): Promise<void> {
    const profileLoadVersion: number = this.profileLoadVersion;
    const dto: MinFactoryUserDto = await this.userRepository.get();
    const domain: MinFactoryUser = MinFactoryDtoMapper.userDtoToDomain(dto);
    if (profileLoadVersion === this.profileLoadVersion) {
      this.cachedUser.set(domain);
    }
  }
}
