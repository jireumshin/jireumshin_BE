import { Injectable, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';

const HOUR_MS = 60 * 60 * 1000;
const DEFAULT_HOURLY_BUDGET = 300;

/**
 * 서버 전체 Gemini 호출 예산(시간당). 소진되면 키를 주지 않아 호출부가 규칙기반 판결로 폴백한다.
 * IP 기반 호출 제한은 X-Forwarded-For 조작으로 우회될 수 있어, 비용 상한은 여기서 보장한다.
 * shortcut: 인스턴스 메모리 카운터 — 재시작·sleep 시 초기화. 인스턴스가 여러 대가 되면 Redis 등 공유 저장소로 이전.
 */
@Injectable()
export class GeminiBudgetService {
  private readonly logger = new Logger(GeminiBudgetService.name);
  private windowStart = 0;
  private used = 0;
  private warned = false;

  constructor(private readonly config: ConfigService) {}

  /** 예산이 남아 있으면 1회 차감하고 API 키를 반환. 키가 없거나 예산을 다 썼으면 undefined. */
  take(now = Date.now()): string | undefined {
    const apiKey = this.config.get<string>('GEMINI_API_KEY');
    if (!apiKey) return undefined;

    if (now - this.windowStart >= HOUR_MS) {
      this.windowStart = now;
      this.used = 0;
      this.warned = false;
    }

    const limit =
      Number(this.config.get('GEMINI_HOURLY_BUDGET')) || DEFAULT_HOURLY_BUDGET;
    if (this.used >= limit) {
      if (!this.warned) {
        this.logger.warn(`Gemini 시간당 예산(${limit}회) 소진 — 규칙기반 판결로 전환`);
        this.warned = true;
      }
      return undefined;
    }
    this.used += 1;
    return apiKey;
  }
}
