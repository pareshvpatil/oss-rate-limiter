import {
  Table,
  Column,
  Model,
  DataType,
  PrimaryKey,
  AutoIncrement,
} from 'sequelize-typescript';

@Table({
  tableName: 'rate_limit_defaults',
  timestamps: true,
  underscored: true,
})
export class RateLimitDefaults extends Model {
  @PrimaryKey
  @AutoIncrement
  @Column({ type: DataType.BIGINT })
  declare id: number;

  @Column({
    type: DataType.ENUM('SLIDING_WINDOW', 'TOKEN_BUCKET'),
    defaultValue: 'TOKEN_BUCKET',
  })
  algorithm!: string;

  @Column({ type: DataType.INTEGER, defaultValue: 100 })
  rateLimit!: number;

  @Column({ type: DataType.INTEGER, defaultValue: 120 })
  burstLimit!: number;

  @Column({ type: DataType.INTEGER, defaultValue: 60 })
  windowSizeSeconds!: number;

  @Column({ type: DataType.FLOAT, defaultValue: 0.85 })
  softLimitPct!: number;
}
