const levels = {
  ERROR: 'ERROR',
  WARN: 'WARN',
  INFO: 'INFO',
  DEBUG: 'DEBUG',
};

const log = (level, message, data = null) => {
  const timestamp = new Date().toISOString();
  let logMessage = `[${timestamp}] [${level}] ${message}`;
  
  if (data) {
    if (data instanceof Error) {
      logMessage += `\nStack: ${data.stack}`;
    } else {
      logMessage += `\nData: ${JSON.stringify(data, null, 2)}`;
    }
  }

  // In production, we could pipe this to a file or external service (e.g., Winston/Pino)
  if (level === levels.ERROR) {
    console.error(logMessage);
  } else if (level === levels.WARN) {
    console.warn(logMessage);
  } else {
    console.log(logMessage);
  }
};

export const logger = {
  error: (msg, data) => log(levels.ERROR, msg, data),
  warn: (msg, data) => log(levels.WARN, msg, data),
  info: (msg, data) => log(levels.INFO, msg, data),
  debug: (msg, data) => log(levels.DEBUG, msg, data),
};
