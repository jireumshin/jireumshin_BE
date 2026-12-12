import { ConfigService } from '@nestjs/config';
import { clientIp, makeThrottleTracker } from '../common/throttle-tracker';
import { GeminiBudgetService } from './gemini-budget.service';

const config = (env: Record<string, string | undefined>) =>
  ({ get: (k: string) => env[k] }) as unknown as ConfigService;

describe('GeminiBudgetService', () => {
  it('예산 안에서는 키를 주고, 소진되면 undefined(규칙기반 폴백)', () => {
    const budget = new GeminiBudgetService(
      config({ GEMINI_API_KEY: 'k', GEMINI_HOURLY_BUDGET: '2' }),
    );
    expect(budget.take(0)).toBe('k');
    expect(budget.take(1)).toBe('k');
    expect(budget.take(2)).toBeUndefined();
  });

  it('한 시간이 지나면 예산이 다시 채워진다', () => {
    const budget = new GeminiBudgetService(
      config({ GEMINI_API_KEY: 'k', GEMINI_HOURLY_BUDGET: '1' }),
    );
    expect(budget.take(0)).toBe('k');
    expect(budget.take(1000)).toBeUndefined();
    expect(budget.take(60 * 60 * 1000)).toBe('k');
  });

  it('키가 없으면 항상 undefined', () => {
    expect(new GeminiBudgetService(config({})).take()).toBeUndefined();
  });
});

describe('throttle tracker', () => {
  it('X-Forwarded-For 맨 앞 IP를 쓴다', () => {
    expect(
      clientIp({ headers: { 'x-forwarded-for': '1.1.1.1, 10.0.0.1' }, ip: '10.0.0.2' }),
    ).toBe('1.1.1.1');
    expect(clientIp({ headers: {}, ip: '10.0.0.2' })).toBe('10.0.0.2');
  });

  it('유효한 로그인 쿠키면 유저 ID, 위조 토큰이면 IP', async () => {
    const track = makeThrottleTracker({
      verifyAsync: async (t: string) => {
        if (t !== 'good') throw new Error('invalid');
        return { sub: 'user-1' };
      },
    } as never);
    const headers = { 'x-forwarded-for': '1.1.1.1' };
    expect(await track({ cookies: { access_token: 'good' }, headers })).toBe('u:user-1');
    expect(await track({ cookies: { access_token: 'forged' }, headers })).toBe('ip:1.1.1.1');
  });
});
