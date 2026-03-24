import { Inject, Injectable, Logger, OnModuleInit } from '@nestjs/common';
import { REDIS_ABUSE_CLIENT } from '../redis/redis.module';
import Redis from 'ioredis';

@Injectable()
export class AbuseDetectionWorker implements OnModuleInit {
  private readonly logger = new Logger(AbuseDetectionWorker.name);
  private readonly streamName = 'rl:events';
  private readonly groupName = 'abuse-detection-group';
  private readonly consumerName = 'consumer-1';

  constructor(@Inject(REDIS_ABUSE_CLIENT) private readonly redis: Redis) {}

  async onModuleInit() {
    try {
      await this.redis.xgroup(
        'CREATE',
        this.streamName,
        this.groupName,
        '$',
        'MKSTREAM',
      );
    } catch (e: any) {
      this.logger.warn(
        `Failed to create Redis group for abuse detection: ${e.message}`,
      );
    }

    this.poll().catch(this.logger.error);
  }

  private async poll() {
    while (true) {
      try {
        const results = (await this.redis.xreadgroup(
          'GROUP',
          this.groupName,
          this.consumerName,
          'COUNT',
          10,
          'BLOCK',
          5000,
          'STREAMS',
          this.streamName,
          '>',
        )) as any;

        if (results) {
          for (const [, messages] of results) {
            for (const [id, fields] of messages) {
              const event: any = {};
              for (let i = 0; i < fields.length; i += 2) {
                event[fields[i]] = fields[i + 1];
              }

              this.processEvent(event);
              await this.redis.xack(this.streamName, this.groupName, id);
            }
          }
        }
      } catch (e: any) {
        this.logger.error(`Abuse Detection Worker error: ${e.message}`);
        await new Promise((resolve) => setTimeout(resolve, 5000));
      }
    }
  }

  private processEvent(event: any) {
    if (event.status_code === '429') {
      this.logger.warn(
        `[ABUSE ALERT] Tenant ${event.tenant_id} hit Hard Throttle on ${event.route} from IP ${event.ip}`,
      );
    }
  }
}
