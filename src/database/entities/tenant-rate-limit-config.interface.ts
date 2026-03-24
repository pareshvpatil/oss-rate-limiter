export interface ITenantRateLimitConfig {
  tenantId: number;
  algorithm: string;
  rateLimit: number;
  burstLimit: number;
  windowSizeSeconds: number;
  softLimitPct: number;
  status: string;
  globalOverride: boolean;
  customRoutes?: any;
  failClosed: boolean;
  createdBy?: string;
  updatedBy?: string;
  createdAt?: Date;
  updatedAt?: Date;
}
