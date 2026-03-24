import { Controller, Get, Query } from '@nestjs/common';
import { ApiService } from '../services/api.service';

@Controller('api')
export class ApiController {
  constructor(private readonly apiService: ApiService) {}

  @Get('call')
  async call(@Query('port') port: string) {
    return this.apiService.callDownstream(Number.parseInt(port, 10) || 8080);
  }
}
