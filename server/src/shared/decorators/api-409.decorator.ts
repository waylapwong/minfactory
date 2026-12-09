import { applyDecorators } from '@nestjs/common';
import { ApiConflictResponse, ApiResponseOptions } from '@nestjs/swagger';

export function API_409(options?: ApiResponseOptions) {
  return applyDecorators(ApiConflictResponse({ description: 'Conflict', ...options }));
}
