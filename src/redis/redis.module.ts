import { Module, Global, OnModuleInit, Inject, Logger } from '@nestjs/common';
import Redis from 'ioredis';
import config from '../config';
import * as fs from 'node:fs/promises';
import * as path from 'node:path';

export const REDIS_CLIENT = 'REDIS_CLIENT';
export const REDIS_ABUSE_CLIENT = 'REDIS_ABUSE_CLIENT';
export const REDIS_SCRIPTS = 'REDIS_SCRIPTS';

@Global()
@Module({
  providers: [
    {
      provide: REDIS_CLIENT,
      useFactory: () => {
        const host = config.get('redis:host');
        return new Redis({
          host: host === 'localhost' ? '127.0.0.1' : host,
          port: config.get('redis:port'),
          password: config.get('redis:password'),
          maxRetriesPerRequest: 3,
          enableReadyCheck: true,
          lazyConnect: false,
          family: 4, // Force IPv4
          connectTimeout: 5000,
          commandTimeout: 5000,
          enableOfflineQueue: false,
          retryStrategy: (times) => {
            if (times > 3) return null;
            return Math.min(times * 50, 500);
          },
        });
      },
    },
    {
      provide: REDIS_ABUSE_CLIENT,
      useFactory: () => {
        const host = config.get('redis:host');
        return new Redis({
          host: host === 'localhost' ? '127.0.0.1' : host,
          port: config.get('redis:port'),
          password: config.get('redis:password'),
          maxRetriesPerRequest: 3,
          enableReadyCheck: true,
          lazyConnect: false,
          family: 4, // Force IPv4
          connectTimeout: 5000,
          commandTimeout: 5000,
          enableOfflineQueue: false,
          retryStrategy: (times) => {
            if (times > 3) return null;
            return Math.min(times * 50, 500);
          },
        });
      },
    },
    {
      provide: REDIS_SCRIPTS,
      useValue: {
        tokenBucket: '',
        slidingWindow: '',
      },
    },
  ],
  exports: [REDIS_CLIENT, REDIS_ABUSE_CLIENT, REDIS_SCRIPTS],
})
export class RedisModule implements OnModuleInit {
  private readonly logger = new Logger(RedisModule.name);

  constructor(
    @Inject(REDIS_CLIENT) private readonly redis: Redis,
    @Inject(REDIS_SCRIPTS) private readonly scripts: any,
  ) {}

  async onModuleInit() {
    const scriptsDir = path.resolve(__dirname, '..', 'redis', 'scripts');

    try {
      // Flush all scripts to ensure we're using the latest versions
      await this.redis.script('FLUSH');
      this.logger.log('Flushed all Redis scripts');

      const tokenBucketScript = await fs.readFile(
        path.join(scriptsDir, 'token_bucket.lua'),
        'utf8',
      );
      const slidingWindowScript = await fs.readFile(
        path.join(scriptsDir, 'sliding_window.lua'),
        'utf8',
      );

      this.scripts.tokenBucket = await this.redis.script(
        'LOAD',
        tokenBucketScript,
      );
      this.scripts.slidingWindow = await this.redis.script(
        'LOAD',
        slidingWindowScript,
      );

      this.logger.log(
        `Redis Lua scripts loaded successfully - tokenBucket: ${this.scripts.tokenBucket}, slidingWindow: ${this.scripts.slidingWindow}`,
      );
    } catch (error: any) {
      this.logger.error(`Failed to load Redis Lua scripts: ${error.message}`);
    }
  }
}
