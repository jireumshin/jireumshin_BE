import type { JwtService } from '@nestjs/jwt';

type Req = {
  cookies?: Record<string, string | undefined>;
  headers?: Record<string, string | string[] | undefined>;
  ip?: string;
};

/**
 * 클라이언트 IP. Render 프록시 뒤라 req.ip는 항상 프록시 주소 → X-Forwarded-For 맨 앞 값을 쓴다.
 * shortcut: Render는 클라이언트가 보낸 XFF를 지우지 않고 덧붙이므로 조작 가능. 비용은 GeminiBudgetService가 별도로 막는다.
 */
export function clientIp(req: Req): string {
  const xff = req.headers?.['x-forwarded-for'];
  const first = (Array.isArray(xff) ? xff[0] : xff)?.split(',')[0]?.trim();
  return first || req.ip || 'unknown';
}

/** 호출 제한 기준 키 — 유효한 로그인 쿠키면 유저 ID, 아니면 IP. 서명 검증 없이 쓰면 가짜 토큰으로 한도를 우회할 수 있다. */
export function makeThrottleTracker(jwt: Pick<JwtService, 'verifyAsync'>) {
  return async (req: Req): Promise<string> => {
    const token = req.cookies?.access_token;
    if (token) {
      try {
        const payload = await jwt.verifyAsync<{ sub?: string }>(token);
        if (payload?.sub) return `u:${payload.sub}`;
      } catch {
        // 만료·위조 토큰은 익명으로 취급
      }
    }
    return `ip:${clientIp(req)}`;
  };
}
