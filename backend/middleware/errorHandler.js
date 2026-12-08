module.exports = (err, req, res, next) => {
  if (res.headersSent) return next(err);
  let status = 500;
  let message = 'Internal server error';
  let messages;
  if (err.name === 'ValidationError') {
    status = 400;
    messages = Object.values(err.errors).map(e => e.message);
    message = messages.join('; ');
  } else if (err.code === 11000) {
    status = 409; message = 'A record with this unique value already exists';
  } else if (err.name === 'CastError') {
    status = 400; message = 'Invalid ID or field value';
  } else if (err.type === 'entity.parse.failed') {
    status = 400; message = 'Invalid JSON request body';
  } else if (err.type === 'entity.too.large') {
    status = 400; message = 'Request body is too large';
  }
  if (status === 500) console.error('[ERROR]', err.message);
  // Keep the frontend message string and expose the requested validation message list.
  res.status(status).json({ success: false, message, ...(messages ? { messages } : {}) });
};
