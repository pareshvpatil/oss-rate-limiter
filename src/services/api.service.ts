import { Injectable } from '@nestjs/common';

@Injectable()
export class ApiService {
  constructor() {}

  async callDownstream(port: number) {
    return { port, status: 'ok', mocked: true };
  }
}
