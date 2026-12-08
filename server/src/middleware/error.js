import multer from 'multer';

export function notFound(req, res) {
  res.status(404).json({ message: 'Route not found' });
}

// Every error ends up here, so responses always look the same.
export function errorHandler(error, req, res, next) {
  if (error instanceof multer.MulterError) {
    const message = error.code === 'LIMIT_FILE_SIZE' ? 'File must be 5 MB or smaller' : 'Upload failed';
    return res.status(400).json({ message });
  }
  if (error.code === 11000) return res.status(409).json({ message: 'That record already exists' });

  const status = error.status || 500;
  if (status >= 500) console.error(error);
  // Internal details are never sent to the client.
  res.status(status).json({
    message: status >= 500 ? 'Something went wrong. Please try again.' : error.message,
    fields: error.fields,
  });
}
