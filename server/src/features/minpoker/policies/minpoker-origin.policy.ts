export class MinPokerOriginPolicy {
  public static getCookieSameSite(): 'lax' | 'none' | 'strict' {
    const value: string = (process.env.MINPOKER_COOKIE_SAME_SITE ?? 'lax').toLowerCase();
    if (value !== 'lax' && value !== 'none' && value !== 'strict') {
      throw new Error('MINPOKER_COOKIE_SAME_SITE must be lax, none, or strict');
    }
    return value;
  }
}
