import { Request } from 'express';
import { FirebaseIdentityDto } from './firebase-identity.dto.js';

export interface RequestWithIdentity extends Request {
  identity: FirebaseIdentityDto;
}
