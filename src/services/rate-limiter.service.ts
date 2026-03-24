import { Injectable, Inject, Logger } from '@nestjs/common';
import { InjectModel } from '@nestjs/sequelize';
import {
  REDIS_CLIENT,
  REDIS_ABUSE_CLIENT,
  REDIS_SCRIPTS,
} from '../redis/redis.module';
import { TenantRateLimitConfig } from '../database/entities/tenant-rate-limit-config.entity';
import { RateLimitDefaults } from '../database/entities/rate-limit-defaults.entity';
import Redis from 'ioredis';

@Injectable()
export class RateLimiterService {
  private readonly logger = new Logger(RateLimiterService.name);
  private readonly fallbackConfig = {
    algorithm: 'TOKEN_BUCKET',
    rateLimit: 100,
    burstLimit: 120,
    windowSizeSeconds: 60,
    softLimitPct: 0.85,
  };

  constructor(
    @Inject(REDIS_CLIENT) private readonly redis: Redis,
    @Inject(REDIS_ABUSE_CLIENT) private readonly abuseRedis: Redis,
    @Inject(REDIS_SCRIPTS) private readonly scripts: any,
    @InjectModel(TenantRateLimitConfig)
    private readonly tenantConfigModel: typeof TenantRateLimitConfig,
    @InjectModel(RateLimitDefaults)
    private readonly defaultsModel: typeof RateLimitDefaults,
  ) {}

  async checkRateLimit(tenantId: string, route: string, ip: string) {
    const now = Math.floor(Date.now() / 1000);
    const config = await this.resolveConfig(tenantId);

    let allowed = false;
    let currentCount = 0;

    let burstUsed = false;

    try {
      if (config.algorithm === 'TOKEN_BUCKET') {
        const key = `rl:tb:tid:${tenantId}`;
        const burstKey = `rl:tb:burst:${tenantId}`;
        const result = await this.redis.evalsha(
          this.scripts.tokenBucket,
          2,
          key,
          burstKey,
          config.rateLimit / config.windowSizeSeconds,
          config.rateLimit,
          now,
          1,
          config.burstLimit,
        );
        allowed = result[0] === 1;
        currentCount = result[1];
        burstUsed = result[4] === 1;
      } else {
        const key = `rl:sw:tid:${tenantId}:${Math.floor(now / config.windowSizeSeconds)}`;
        const result = await this.redis.evalsha(
          this.scripts.slidingWindow,
          1,
          key,
          config.windowSizeSeconds,
          config.rateLimit,
          now,
        );
        allowed = result[0] === 1;
        currentCount = result[1];
      }
    } catch (e: any) {
      this.logger.error(`Redis error for tenant ${tenantId}: ${e.message}`);
      if (config.failClosed) return { allowed: false, status: 'REDIS_ERROR' };
      return { allowed: true, status: 'REDIS_ERROR_FAIL_OPEN' };
    }

    this.logForAbuseDetection(tenantId, route, ip, allowed, now);

    if (burstUsed) {
      this.logger.warn(
        `Burst capacity used for tenant ${tenantId}. Burst cooldown active for 6 hours.`,
      );
    }

    const softLimit = config.rateLimit * config.softLimitPct;
    let status = allowed ? 'ALLOWED' : 'HARD_THROTTLE';
    if (allowed && currentCount > softLimit) {
      status = 'SOFT_THROTTLE';
    }

    return {
      allowed,
      status,
      limit: config.rateLimit,
      remaining: Math.max(0, config.rateLimit - currentCount),
      reset: now + config.windowSizeSeconds,
      burstUsed,
    };
  }

  private logForAbuseDetection(
    tenantId: string,
    route: string,
    ip: string,
    allowed: boolean,
    now: number,
  ) {
    this.abuseRedis
      .xadd(
        'rl:events',
        'MAXLEN',
        '~',
        10000,
        '*',
        'tenant_id',
        tenantId,
        'route',
        route,
        'ip',
        ip,
        'status_code',
        allowed ? '200' : '429',
        'ts',
        now.toString(),
      )
      .catch((err) =>
        this.logger.error(`Failed to log abuse detection: ${err.message}`),
      );
  }

  private async resolveConfig(tenantId: string) {
    const cacheKey = `rl:cfg:${tenantId}`;
    const cached = await this.redis.get(cacheKey);

    if (cached) {
      return JSON.parse(cached);
    }

    try {
      const dbConfig = await this.tenantConfigModel.findOne({
        where: { tenantId, status: 'ACTIVE' },
      });

      if (dbConfig) {
        const configData = dbConfig.toJSON();
        await this.redis.set(cacheKey, JSON.stringify(configData), 'EX', 1800);
        return configData;
      }

      const defaults = await this.defaultsModel.findOne();
      if (defaults) {
        return defaults.toJSON();
      }
    } catch (e: any) {
      this.logger.error(`Config DB error for tenant ${tenantId}: ${e.message}`);
    }

    return this.fallbackConfig;
  }
}
