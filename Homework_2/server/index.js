import express from 'express';

const app = express();
app.use(express.json({ limit: '32kb' }));
const port = Number(process.env.PORT || 3001);
app.listen(port, () => console.log(`Homework 2 API listening on port ${port}`));
