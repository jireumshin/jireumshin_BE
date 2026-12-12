import { Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { APP_GUARD } from '@nestjs/core';
import { JwtService } from '@nestjs/jwt';
import { ThrottlerGuard, ThrottlerModule } from '@nestjs/throttler';
import { makeThrottleTracker } from './common/throttle-tracker';
import { HealthController } from './health/health.controller';
import { PrismaModule } from './prisma/prisma.module';
import { TrialsModule } from './trials/trials.module';
import { AuthModule } from './auth/auth.module';
import { MailModule } from './mail/mail.module';
import { UploadsModule } from './uploads/uploads.module';
import { OptionsModule } from './options/options.module';

@Module({
  imports: [
    ConfigModule.forRoot({ isGlobal: true }),
    PrismaModule,
    MailModule,
    TrialsModule,
    AuthModule,
    UploadsModule,
    OptionsModule,
    // 유저(로그인 쿠키) 또는 IP 기준 호출 제한. 기본 분당 300회, 비용 드는 API는 라우트에서 @Throttle로 시간당 한도
    // shortcut: 메모리 저장소 — Render 단일 인스턴스 기준, 재시작 시 초기화. 인스턴스가 늘면 Redis 스토리지로 교체
    ThrottlerModule.forRootAsync({
      imports: [AuthModule],
      inject: [JwtService],
      useFactory: (jwt: JwtService) => ({
        throttlers: [{ name: 'default', ttl: 60_000, limit: 300 }],
        errorMessage: '요청이 너무 많아요. 잠시 후 다시 시도해 주세요.',
        getTracker: makeThrottleTracker(jwt),
      }),
    }),
  ],
  controllers: [HealthController],
  providers: [{ provide: APP_GUARD, useClass: ThrottlerGuard }],
})
export class AppModule {}
