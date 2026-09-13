import {
  ExceptionFilter,
  Catch,
  ArgumentsHost,
  HttpException,
  HttpStatus,
  Logger,
} from '@nestjs/common';
import { Response } from 'express';

@Catch()
export class GlobalExceptionFilter implements ExceptionFilter {
  private readonly logger = new Logger(GlobalExceptionFilter.name);

  catch(exception: unknown, host: ArgumentsHost) {
    const ctx = host.switchToHttp();
    const response = ctx.getResponse<Response>();

    let status = HttpStatus.INTERNAL_SERVER_ERROR;
    let message: string | string[] = '服务器内部错误';

    if (exception instanceof HttpException) {
      status = exception.getStatus();
      const res = exception.getResponse();
      if (typeof res === 'string') {
        message = res;
      } else if (typeof res === 'object') {
        const obj = res as any;
        message = obj.message || message;
      }

      // 记录服务端日志，避免业务异常在生产静默无痕
      const req = ctx.getRequest<Request>();
      const detail = `${req?.method || '-'} ${req?.url || '-'} -> ${status} ${JSON.stringify(message)}`;
      if (status >= 500) {
        this.logger.error(detail, exception.stack);
      } else {
        this.logger.warn(detail);
      }
    } else if (exception instanceof Error) {
      this.logger.error(`未捕获异常: ${exception.message}`, exception.stack);
    }

    // 确保 message 是合理的格式
    const displayMessage = Array.isArray(message) ? message[0] || '服务器内部错误' : message;

    response.status(status).json({
      statusCode: status,
      message: displayMessage,
      timestamp: new Date().toISOString(),
    });
  }
}