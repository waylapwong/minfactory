import { Controller } from '@nestjs/common';
import { ApiTags } from '@nestjs/swagger';
import { MinApp } from '../../shared/enums/minapp.enum.js';

@Controller('minfactory')
@ApiTags(MinApp.MinFactory)
export class MinFactoryController {}
