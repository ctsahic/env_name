const express = require('express');
const path = require('path');
const fs = require('fs');
const app = express();
const port = 3000;

const envOwnerPath = '/data/envOwner.txt';

app.use(express.json());
app.use(express.static(path.join(__dirname, 'public')));

function saveOwner(envId, ownerName) {
  let content = '';
  try {
    content = fs.readFileSync(envOwnerPath, 'utf8');
  } catch {
    console.log('📝 Creating new envOwner.txt');
  }

  const lines = content.split('\n').filter(line => line.trim().length > 0);
  const updatedLines = lines.filter(line => {
    const [_, id] = line.split(';');
    return id !== envId;
  });
  
  updatedLines.push(`${ownerName};${envId}`);
  fs.writeFileSync(envOwnerPath, updatedLines.join('\n') + '\n');
  console.log(`📄 Updated envOwner.txt: ${ownerName};${envId}`);
}

app.post('/api/env-click', (req, res) => {
  const { envId, envName, timestamp } = req.body;
  console.log(`🌐 ENV CLICKED: ${envName} (${envId}) at ${timestamp}`);
  res.json({ success: true });
});

app.post('/api/save-name', (req, res) => {
  const { envId, envName, selectedName, timestamp } = req.body;
  try {
    saveOwner(envId, selectedName);
    console.log(`💾 NAME SAVED: '${selectedName}' for ${envName} (${envId}) at ${timestamp}`);
    res.json({ success: true });
  } catch (err) {
    console.error('❌ Error saving owner:', err);
    res.status(500).json({ success: false, error: err.message });
  }
});

// API חדש לקריאת בעלים
app.get('/api/owners', (req, res) => {
  try {
    const content = fs.readFileSync(envOwnerPath, 'utf8');
    const owners = {};
    content.split('\n').forEach(line => {
      if (line.trim()) {
        const [name, envId] = line.split(';');
        owners[envId] = name;
      }
    });
    res.json(owners);
  } catch (err) {
    res.json({});
  }
});

app.get('/', (req, res) => {
  res.sendFile(path.join(__dirname, 'public', 'index.html'));
});

app.listen(port, () => {
  console.log(`🚀 Server running at http://localhost:${port}`);
  console.log(`💾 Owners file: ${envOwnerPath}`);
});
