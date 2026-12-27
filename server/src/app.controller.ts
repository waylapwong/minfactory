import { Controller, Get } from '@nestjs/common';
import { ApiOperation, ApiTags } from '@nestjs/swagger';
import { API_200 } from './shared/decorators/api-200.decorator.js';
import { MinApp } from './shared/enums/minapp.enum.js';

@Controller()
@ApiTags(MinApp.MinFactory)
export class AppController {
  @Get('health')
  @ApiOperation({ operationId: 'getHealth', summary: 'Check backend availability' })
  @API_200()
  public getHealth(): void {}
}
