import {
  Table,
  Column,
  Model,
  DataType,
  PrimaryKey,
  AutoIncrement,
} from 'sequelize-typescript';

@Table({ tableName: 'abuse_rules', timestamps: true, underscored: true })
export class AbuseRule extends Model {
  @PrimaryKey
  @AutoIncrement
  @Column({ type: DataType.BIGINT })
  declare id: number;

  @Column({ type: DataType.BIGINT, allowNull: true })
  tenantId!: number;

  @Column({
    type: DataType.ENUM('RPS_SPIKE', 'SUSTAINED_NEAR_LIMIT', 'IP_DIVERSITY'),
  })
  ruleType!: string;

  @Column({ type: DataType.FLOAT })
  threshold!: number;

  @Column({ type: DataType.ENUM('ALERT', 'SOFT_BLOCK', 'HARD_BLOCK') })
  action!: string;
}
