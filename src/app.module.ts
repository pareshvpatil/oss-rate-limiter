import { Module } from '@nestjs/common';
import { DatabaseModule } from './database/database.module';
import { RedisModule } from './redis/redis.module';
import { RateLimiterModule } from './modules/rate-limiter.module';
import { GatewayModule } from './gateway/gateway.module';
import { ApiModule } from './controllers/api.module';

@Module({
  imports: [
    DatabaseModule,
    RedisModule,
    RateLimiterModule,
    GatewayModule,
    ApiModule,
  ],
})
export class AppModule {}
