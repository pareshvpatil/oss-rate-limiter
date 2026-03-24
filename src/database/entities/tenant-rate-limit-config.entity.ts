import {
  Table,
  Column,
  Model,
  DataType,
  PrimaryKey,
} from 'sequelize-typescript';
import { ITenantRateLimitConfig } from './tenant-rate-limit-config.interface';

@Table({
  tableName: 'tenant_rate_limit_configs',
  timestamps: true,
  underscored: true,
})
export class TenantRateLimitConfig
  extends Model<TenantRateLimitConfig>
  implements ITenantRateLimitConfig
{
  @PrimaryKey
  @Column({ type: DataType.BIGINT })
  tenantId!: number;

  @Column({
    type: DataType.ENUM('SLIDING_WINDOW', 'TOKEN_BUCKET'),
    defaultValue: 'TOKEN_BUCKET',
  })
  algorithm!: string;

  @Column({ type: DataType.INTEGER })
  rateLimit!: number;

  @Column({ type: DataType.INTEGER })
  burstLimit!: number;

  @Column({ type: DataType.INTEGER, defaultValue: 60 })
  windowSizeSeconds!: number;

  @Column({ type: DataType.FLOAT, defaultValue: 0.85 })
  softLimitPct!: number;

  @Column({ type: DataType.ENUM('ACTIVE', 'INACTIVE'), defaultValue: 'ACTIVE' })
  status!: string;

  @Column({ type: DataType.BOOLEAN, defaultValue: false })
  globalOverride!: boolean;

  @Column({ type: DataType.JSONB, allowNull: true })
  customRoutes?: any;

  @Column({ type: DataType.BOOLEAN, defaultValue: false })
  failClosed!: boolean;

  @Column({ type: DataType.STRING })
  createdBy!: string;

  @Column({ type: DataType.STRING })
  updatedBy!: string;
}
