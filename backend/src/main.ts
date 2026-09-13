import { NestFactory } from '@nestjs/core';
import { ValidationPipe } from '@nestjs/common';
import { SwaggerModule, DocumentBuilder } from '@nestjs/swagger';
import { NestExpressApplication } from '@nestjs/platform-express';
import { AppModule } from './app.module';
import { GlobalExceptionFilter } from './common/filters/global-exception.filter';
import { join } from 'path';

async function bootstrap() {
  const app = await NestFactory.create<NestExpressApplication>(AppModule);

  // 配置静态文件服务（用于访问上传的文件）
  app.useStaticAssets(join(__dirname, '..', 'uploads'), {
    prefix: '/uploads/',
  });

  // 全局前缀
  app.setGlobalPrefix('api/v1');

  // 全局验证管道
  app.useGlobalPipes(
    new ValidationPipe({
      transform: true,
      whitelist: true,
    }),
  );

  // 全局异常过滤器
  app.useGlobalFilters(new GlobalExceptionFilter());

  // CORS配置：生产环境必须显式配置白名单，不允许通配
  // 注意空数组在 JS 中是真值，必须用 length 判断，否则 CORS_ORIGIN= 会被放过并退回"允许所有来源"
  const corsOrigin =
    process.env.CORS_ORIGIN?.split(',').map((s) => s.trim()).filter(Boolean) ?? [];
  if (process.env.NODE_ENV === 'production' && corsOrigin.length === 0) {
    throw new Error('生产环境必须配置 CORS_ORIGIN 白名单');
  }
  app.enableCors({
    origin: corsOrigin.length > 0 ? corsOrigin : true,
    credentials: true,
  });

  // Swagger API文档（仅非生产环境暴露）
  if (process.env.NODE_ENV !== 'production') {
    const config = new DocumentBuilder()
      .setTitle('长者伴 API')
      .setDescription('智慧养老服务平台 API文档')
      .setVersion('1.0')
      .addBearerAuth()
      .addTag('auth', '认证模块')
      .addTag('user', '用户模块')
      .addTag('health', '健康模块')
      .addTag('story', '故事模块')
      .addTag('social', '社交模块')
      .addTag('ai', 'AI模块')
      .addTag('order', '订单模块')
      .build();

    const document = SwaggerModule.createDocument(app, config);
    SwaggerModule.setup('api-docs', app, document);
  }

  const port = process.env.PORT || 3000;
  await app.listen(port);

  console.log(`🚀 应用启动成功！`);
  console.log(`📝 API文档: http://localhost:${port}/api-docs`);
  console.log(`🔗 API地址: http://localhost:${port}/api/v1`);
}

bootstrap();

