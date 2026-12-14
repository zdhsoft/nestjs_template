import { LoggerService } from '@nestjs/common';
import { getLogger } from 'xmcommon';

const log = getLogger('nest');
/**
 * nest的日志类
 * - 参数类型用 unknown[]，与 LoggerService 的签名保持兼容
 */
export class XNestLogger implements LoggerService {
    log(...paramMsg: unknown[]) {
        log.info(...paramMsg);
    }
    error(...paramMsg: unknown[]) {
        log.error(...paramMsg);
    }
    warn(...paramMsg: unknown[]) {
        log.warn(...paramMsg);
    }
    debug(...paramMsg: unknown[]) {
        log.debug(...paramMsg);
    }
    verbose(...paramMsg: unknown[]) {
        log.trace(...paramMsg);
    }
}
