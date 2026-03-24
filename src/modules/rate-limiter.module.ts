import { Module, Global } from '@nestjs/common';
import { SequelizeModule } from '@nestjs/sequelize';
import { RateLimiterService } from '../services/rate-limiter.service';
import { RedisModule } from '../redis/redis.module';
import { DatabaseModule } from '../database/database.module';
import { TenantRateLimitConfig } from '../database/entities/tenant-rate-limit-config.entity';
import { RateLimitDefaults } from '../database/entities/rate-limit-defaults.entity';
import { AbuseRule } from '../database/entities/abuse-rule.entity';
import { AbuseDetectionWorker } from '../services/abuse-detection.worker';

@Global()
@Module({
  imports: [
    RedisModule,
    DatabaseModule,
    SequelizeModule.forFeature([
      TenantRateLimitConfig,
      RateLimitDefaults,
      AbuseRule,
    ]),
  ],
  providers: [RateLimiterService, AbuseDetectionWorker],
  exports: [RateLimiterService],
})
export class RateLimiterModule {}
