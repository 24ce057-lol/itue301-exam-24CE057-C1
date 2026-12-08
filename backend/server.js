require('dotenv').config({ path: require('node:path').join(__dirname, '.env'), quiet: true });
const express = require('express');
const cors = require('cors');
const app = express();
app.use(require('./middleware/requestLogger'));
app.use(express.json({ limit: '100kb' }));
app.use(cors({ origin: ['http://localhost:5173', 'http://localhost:4173'], exposedHeaders: ['X-Cache'] }));
app.use('/api/v1/auth', require('./routes/authRoutes'));
app.use('/api/v1/hubs', require('./routes/hubRoutes'));
app.use('/api/v1/parcels', require('./routes/parcelRoutes'));
app.use((req, res) => res.status(404).json({ success: false, message: 'Route not found' }));
app.use(require('./middleware/errorHandler'));
async function start() {
  if (!process.env.JWT_SECRET || process.env.JWT_SECRET.length < 32) throw new Error('Set a secure JWT_SECRET of at least 32 characters');
  await require('./config/db')();
  await Promise.all(['Customer', 'Hub', 'Parcel'].map(name => require(`./models/${name}`).init()));
  require('./listeners/notificationListener')();
  return app.listen(process.env.PORT || 5000, '0.0.0.0', () => console.log(`[SERVER] http://localhost:${process.env.PORT || 5000}/api/v1`));
}
if (require.main === module) start().catch(err => { console.error('[STARTUP]', err.message); process.exit(1); });
module.exports = { app, start };
