import { SetMetadata } from '@nestjs/common';

export const SKIP_SOCKET_AUTHENTICATION = 'skipSocketAuthentication';

export const SkipSocketAuthentication = (): MethodDecorator => SetMetadata(SKIP_SOCKET_AUTHENTICATION, true);
