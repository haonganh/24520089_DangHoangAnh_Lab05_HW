import express from 'express';

const app = express();
const port = process.env.PORT || 3000;

app.use(express.json());
app.listen(port, () => console.log(`API listening on port ${port}`));
