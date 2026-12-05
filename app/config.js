// Edit these to match YOUR MySQL installation.
// (The password is the one you set when installing MySQL.)
module.exports = {
  host: process.env.DB_HOST || "localhost",
  port: Number(process.env.DB_PORT || 3306),
  user: process.env.DB_USER || "root",
  password: process.env.DB_PASSWORD || "",
  database: process.env.DB_NAME || "tripster",
  appPort: Number(process.env.PORT || 3000),
};
