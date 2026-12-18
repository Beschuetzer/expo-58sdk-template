import { getOAuth2MobileRuntime } from './config';

export function logDebug(event: string, fields: Record<string, unknown> = {}) {
  getOAuth2MobileRuntime().logger.debug(event, fields);
}

export function logInfo(event: string, fields: Record<string, unknown> = {}) {
  getOAuth2MobileRuntime().logger.info(event, fields);
}

export function logWarn(event: string, fields: Record<string, unknown> = {}) {
  getOAuth2MobileRuntime().logger.warn(event, fields);
}

export function logError(event: string, fields: Record<string, unknown> = {}) {
  getOAuth2MobileRuntime().logger.error(event, fields);
}
