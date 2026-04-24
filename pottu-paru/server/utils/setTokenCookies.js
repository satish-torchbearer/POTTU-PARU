/**
 * Set access token and refresh token as httpOnly cookies on the response.
 */
const setTokenCookies = (res, accessToken, refreshToken) => {
  // Access token cookie — 7 days
  res.cookie('token', accessToken, {
    httpOnly: true,
    secure: process.env.NODE_ENV === 'production',
    sameSite: 'lax',
    maxAge: 7 * 24 * 60 * 60 * 1000, // 7 days in ms
    path: '/',
  });

  // Refresh token cookie — 30 days
  res.cookie('refreshToken', refreshToken, {
    httpOnly: true,
    secure: process.env.NODE_ENV === 'production',
    sameSite: 'lax',
    maxAge: 30 * 24 * 60 * 60 * 1000, // 30 days in ms
    path: '/api/auth/refresh-token',
  });
};

/**
 * Clear both token cookies.
 */
const clearTokenCookies = (res) => {
  res.cookie('token', '', {
    httpOnly: true,
    expires: new Date(0),
    path: '/',
  });
  res.cookie('refreshToken', '', {
    httpOnly: true,
    expires: new Date(0),
    path: '/api/auth/refresh-token',
  });
};

module.exports = { setTokenCookies, clearTokenCookies };
