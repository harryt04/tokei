module.exports = {
  logging: {
    fetches: {
      fullUrl: true,
    },
  },
  // Keep /routine/ intact so the auth proxy can redirect signed-out users.
  skipTrailingSlashRedirect: true,
  reactStrictMode: false,
}
