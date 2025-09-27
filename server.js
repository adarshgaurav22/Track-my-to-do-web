const express = require('express');
const cors = require('cors');
const bodyParser = require('body-parser');
const mysql = require('mysql2');

const app = express();
app.use(cors());
app.use(bodyParser.json());

// Connect to MySQL
const db = mysql.createConnection({
  host: 'localhost',
  user: 'root',
  password: '', // your MySQL password
  database: 'kids_section'
});

db.connect(err => {
  if (err) throw err;
  console.log('Connected to MySQL');

  // Create table if not exists
  const createTable = `
    CREATE TABLE IF NOT EXISTS section_notes (
      id INT AUTO_INCREMENT PRIMARY KEY,
      section VARCHAR(50),
      note TEXT
    )
  `;
  db.query(createTable, (err) => {
    if (err) throw err;
  });
});

// Save note
app.post('/save', (req, res) => {
  const { section, note } = req.body;
  const query = 'INSERT INTO section_notes (section, note) VALUES (?, ?)';
  db.query(query, [section, note], (err, result) => {
    if (err) return res.status(500).send(err);
    res.send({ success: true });
  });
});

// Get notes for a section
app.get('/get/:section', (req, res) => {
  const section = req.params.section;
  const query = 'SELECT * FROM section_notes WHERE section = ?';
  db.query(query, [section], (err, results) => {
    if (err) return res.status(500).send(err);
    const notes = results.map(row => row.note);
    res.send({ notes });
  });
});

// Export all data to Excel
const ExcelJS = require('exceljs');
app.get('/export', async (req, res) => {
  const workbook = new ExcelJS.Workbook();
  const sheet = workbook.addWorksheet('Kids Section Notes');

  sheet.columns = [
    { header: 'ID', key: 'id', width: 10 },
    { header: 'Section', key: 'section', width: 20 },
    { header: 'Note', key: 'note', width: 50 }
  ];

  db.query('SELECT * FROM section_notes', (err, results) => {
    if (err) return res.status(500).send(err);
    results.forEach(row => sheet.addRow(row));
    res.setHeader(
      'Content-Type',
      'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'
    );
    res.setHeader('Content-Disposition', 'attachment; filename="kids_section.xlsx"');
    workbook.xlsx.write(res).then(() => res.end());
  });
});

app.listen(3000, () => console.log('Server running on port 3000'));