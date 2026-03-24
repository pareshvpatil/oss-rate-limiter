import { Module, MiddlewareConsumer, RequestMethod } from '@nestjs/common';
import { GatewayMiddleware } from './gateway.middleware';
import { RateLimiterModule } from '../modules/rate-limiter.module';

@Module({
  imports: [RateLimiterModule],
})
export class GatewayModule {
  configure(consumer: MiddlewareConsumer) {
    consumer
      .apply(GatewayMiddleware)
      .forRoutes({ path: '*', method: RequestMethod.ALL });
  }
}
