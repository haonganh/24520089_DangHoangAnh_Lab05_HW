import mongoose from 'mongoose';
import app from './app.js';
import AppealSignature from '../models/AppealSignature.js';

const port = process.env.PORT || 3000;
const uri = process.env.MONGODB_URI;

if (!uri) throw new Error('MONGODB_URI is required');
await mongoose.connect(uri);
await AppealSignature.init();

app.listen(port, () => console.log(`API listening on port ${port}`));
