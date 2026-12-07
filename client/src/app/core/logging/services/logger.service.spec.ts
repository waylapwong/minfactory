import { LoggerService } from './logger.service';

describe('LoggerService', () => {
  let service: LoggerService;

  beforeEach(() => {
    service = new LoggerService('TestContext');
    vi.spyOn(console, 'debug').mockReturnValue(undefined);
    vi.spyOn(console, 'log').mockReturnValue(undefined);
    vi.spyOn(console, 'warn').mockReturnValue(undefined);
    vi.spyOn(console, 'error').mockReturnValue(undefined);
  });

  it('should call console.debug with the correct format', () => {
    service.debug('test message');

    expect(console.debug).toHaveBeenCalledWith('[DEBUG]   [TestContext] test message');
  });

  it('should call console.log with the correct format', () => {
    service.log('test message');

    expect(console.log).toHaveBeenCalledTimes(1);

    expect(console.log).toHaveBeenCalledWith('[LOG]     [TestContext] test message');
  });

  it('should call console.warn with the correct format', () => {
    service.warn('test message');

    expect(console.warn).toHaveBeenCalledTimes(1);

    expect(console.warn).toHaveBeenCalledWith('[WARN]    [TestContext] test message');
  });

  it('should call console.error with the correct format', () => {
    service.error('test message');

    expect(console.error).toHaveBeenCalledTimes(1);

    expect(console.error).toHaveBeenCalledWith('[ERROR]   [TestContext] test message');
  });

  it('should include the context name in every log output', () => {
    const contextService = new LoggerService('MyServiceName');

    contextService.log('some message');

    expect(console.log).toHaveBeenCalledWith(expect.stringContaining('[MyServiceName]'));
  });
});
