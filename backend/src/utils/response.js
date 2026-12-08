export function sendSuccess(res, data, meta = {}, statusCode = 200) {
  return res.status(statusCode).json({
    success: true,
    data,
    meta: {
      timestamp: new Date().toISOString(),
      requestId: res.locals.requestId ?? null,
      ...meta,
    },
  });
}

export function sendError(res, statusCode, errorCode, message) {
  return res.status(statusCode).json({
    success: false,
    error: errorCode,
    message,
    requestId: res.locals.requestId ?? null,
  });
}
