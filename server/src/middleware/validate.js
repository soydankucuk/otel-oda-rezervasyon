// express-validator kurallarindan donen hatalari toplar; hata varsa 400 ile ayrintili liste dondurur.
const { validationResult } = require('express-validator');

function validate(req, res, next) {
  const result = validationResult(req);
  if (!result.isEmpty()) {
    return res.status(400).json({
      error: 'Geçersiz veri',
      details: result.array().map((e) => ({ field: e.path, message: e.msg })),
    });
  }
  return next();
}

module.exports = validate;
