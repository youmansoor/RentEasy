const AppError = require('../utils/AppError');

const formatZodIssues = (issues = []) => {
  return issues.map((issue) => ({
    field: issue.path.join('.'),
    message: issue.message,
  }));
};

const validate = (schemas = {}) => (req, res, next) => {
  try {
    if (schemas.params) {
      const parsed = schemas.params.safeParse(req.params);
      if (!parsed.success) {
        return next(new AppError('Invalid route parameters', 400, 'VALIDATION_ERROR', formatZodIssues(parsed.error.issues)));
      }
      req.params = parsed.data;
    }

    if (schemas.query) {
      const parsed = schemas.query.safeParse(req.query);
      if (!parsed.success) {
        return next(new AppError('Invalid query parameters', 400, 'VALIDATION_ERROR', formatZodIssues(parsed.error.issues)));
      }
      req.validatedQuery = parsed.data;
    }

    if (schemas.body) {
      const parsed = schemas.body.safeParse(req.body);
      if (!parsed.success) {
        return next(new AppError('Invalid request body', 400, 'VALIDATION_ERROR', formatZodIssues(parsed.error.issues)));
      }
      req.body = parsed.data;
    }

    return next();
  } catch (err) {
    return next(err);
  }
};

module.exports = validate;
