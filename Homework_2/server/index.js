import mongoose from 'mongoose';
import { app } from './app.js';

if (!process.env.MONGODB_URI) throw new Error('MONGODB_URI is required');
await mongoose.connect(process.env.MONGODB_URI);
const port = Number(process.env.PORT || 3001);
app.listen(port, () => console.log(`Homework 2 API listening on port ${port}`));
