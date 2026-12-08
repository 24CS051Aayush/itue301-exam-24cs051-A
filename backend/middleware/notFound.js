/**
 * 404 handler for unmatched API routes.
 */
function notFound(req, res) {
  return res.status(404).json({
    success: false,
    message: `Route ${req.method} ${req.originalUrl} not found.`,
  });
}

module.exports = notFound;
