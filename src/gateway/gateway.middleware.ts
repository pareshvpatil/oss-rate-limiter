import { Injectable, NestMiddleware, HttpStatus, Logger } from '@nestjs/common';
import { Request, Response, NextFunction } from 'express';
import { RateLimiterService } from '../services/rate-limiter.service';

@Injectable()
export class GatewayMiddleware implements NestMiddleware {
  private readonly logger = new Logger(GatewayMiddleware.name);

  constructor(private readonly rateLimiter: RateLimiterService) {}

  async use(req: Request, res: Response, next: NextFunction) {
    const tenantId = (req.headers['x-tenant-id'] as string) || 'default';
    const route = req.path;
    const ip = req.ip || '0.0.0.0';

    const result = await this.rateLimiter.checkRateLimit(tenantId, route, ip);

    if (result.limit) {
      res.setHeader('X-RateLimit-Limit', result.limit);
      res.setHeader('X-RateLimit-Remaining', result.remaining || 0);
      res.setHeader('X-RateLimit-Reset', result.reset || 0);
    }

    if (result.status === 'SOFT_THROTTLE') {
      res.setHeader('X-RateLimit-Warning', 'Near quota limit');
    }

    this.logger.log(
      `Tenant: ${tenantId}, Route: ${route}, Status: ${result.status}, Allowed: ${result.allowed}`,
    );

    if (!result.allowed) {
      const statusCode =
        result.status === 'GLOBAL_CAP_EXCEEDED'
          ? HttpStatus.SERVICE_UNAVAILABLE
          : HttpStatus.TOO_MANY_REQUESTS;
      return res.status(statusCode).json({
        message: 'Rate limit exceeded.',
        status: result.status,
      });
    }

    next();
  }
}
