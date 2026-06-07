const express = require('express');
const app = express();
const PORT = 3000;


app.use(express.json());                 // parse JSON request bodies
app.use(express.static('public'));       // serve static files from /public

app.get('/', (req, res) => {
  res.send('Hello world!');
});

app.listen(PORT, () => {
  console.log(`Server running at http://localhost:${PORT}`);
});

//Mutler configuration and route

const multer = require('multer');
const path = require('path');
const fs = require('fs');

if (!fs.existsSync('uploads')) fs.mkdirSync('uploads');

const storage = multer.diskStorage({
  destination: (req, file, cb) => {
    cb(null, 'uploads/');
  },
  filename: (req, file, cb) => {
    const unique = Date.now() + '-' + Math.round(Math.random() * 1e9);
    cb(null, unique + path.extname(file.originalname));
  }
});

const upload = multer({ storage });

app.post('/upload', upload.single('file'), (req, res) => {
  if (!req.file) return res.status(400).json({ message: 'No file received.' });
  console.log('Received:', req.file.originalname);
  res.json({ message: 'Upload successful.' });
});

