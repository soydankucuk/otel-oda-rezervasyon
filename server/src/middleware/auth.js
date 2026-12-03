// Kimlik ve yetki kontrolu.
// authenticate: istekteki JWT'yi (giris bileti) dogrular; gecerliyse req.user'a kullanici bilgisini koyar.
// requireRole: yalnizca belirtilen role (ornegin 'admin') sahip kullanicilarin gecmesine izin verir.
const jwt = require('jsonwebtoken');

function authenticate(req, res, next) {
  const header = req.headers.authorization || '';
  const [scheme, token] = header.split(' ');
  if (scheme !== 'Bearer' || !token) {
    return res.status(401).json({ error: 'Giriş yapmanız gerekiyor' });
  }
  try {
    const payload = jwt.verify(token, process.env.JWT_SECRET);
    req.user = { id: payload.id, role: payload.role };
    return next();
  } catch {
    return res.status(401).json({ error: 'Oturum geçersiz veya süresi dolmuş' });
  }
}

function requireRole(...roles) {
  return (req, res, next) => {
    if (!req.user || !roles.includes(req.user.role)) {
      return res.status(403).json({ error: 'Bu işlem için yetkiniz yok' });
    }
    return next();
  };
}

function signToken(user) {
  return jwt.sign({ id: user.id, role: user.role }, process.env.JWT_SECRET, {
    expiresIn: process.env.JWT_EXPIRES_IN || '1d',
  });
}

module.exports = { authenticate, requireRole, signToken };
