import { Module } from '@nestjs/common';
import { SequelizeModule } from '@nestjs/sequelize';
import config from '../config';
import { TenantRateLimitConfig } from './entities/tenant-rate-limit-config.entity';
import { RateLimitDefaults } from './entities/rate-limit-defaults.entity';
import { AbuseRule } from './entities/abuse-rule.entity';

@Module({
  imports: [
    SequelizeModule.forRoot({
      dialect: 'postgres',
      host: config.get('db:host'),
      port: config.get('db:port'),
      username: config.get('db:username'),
      password: config.get('db:password'),
      database: config.get('db:database'),
      autoLoadModels: true,
      synchronize: true,
      logging: process.env.NODE_ENV !== 'production',
      models: [TenantRateLimitConfig, RateLimitDefaults, AbuseRule],
    }),
  ],
})
export class DatabaseModule {}
