const express = require('express');
const path = require('path');
const fs = require('fs');

const app = express();
const PORT = process.env.PORT || 3000;

// Store owners under a local `data/` directory inside the project.
// This is more portable than an absolute '/data/...' path and works on Windows.
const DATA_DIR = path.join(__dirname, 'data');
const ENV_OWNER_FILE = path.join(DATA_DIR, 'envOwner.txt');

app.use(express.json());
app.use(express.static(path.join(__dirname, 'public')));

/**
 * Ensure the data directory exists so file operations won't fail.
 * Creates the directory recursively if missing.
 */
function ensureDataDir() {
  try {
    if (!fs.existsSync(DATA_DIR)) {
      fs.mkdirSync(DATA_DIR, { recursive: true });
      console.log(`🗂️  Created data directory: ${DATA_DIR}`);
    }
  } catch (err) {
    console.error('❌ Failed to ensure data directory:', err);
    throw err;
  }
}

/**
 * Read owners file and return an object mapping envId -> ownerName.
 * If the file does not exist or is empty, returns an empty object.
 * @returns {Object<string, string>} owners map
 */
function readOwners() {
  try {
    ensureDataDir();
    const content = fs.readFileSync(ENV_OWNER_FILE, 'utf8');
    const owners = {};
    content.split('\n').forEach(line => {
      const trimmed = line.trim();
      if (!trimmed) return;
      const parts = trimmed.split(';');
      // Expect format: ownerName;envId
      if (parts.length >= 2) {
        const ownerName = parts[0];
        const envId = parts[1];
        owners[envId] = ownerName;
      }
    });
    return owners;
  } catch (err) {
    // If file doesn't exist or can't be read, return empty list.
    return {};
  }
}

/**
 * Save or update the owner for a given envId.
 * The file format is one entry per line: ownerName;envId
 * This function keeps only one owner record per envId.
 * @param {string} envId - The environment id to associate the owner with
 * @param {string} ownerName - The owner's name to save
 */
function saveOwner(envId, ownerName) {
  if (!envId || !ownerName) {
    throw new Error('envId and ownerName are required');
  }

  ensureDataDir();

  const owners = readOwners();
  owners[envId] = ownerName;

  // Convert owners map back into file lines ownerName;envId
  const lines = Object.keys(owners).map(id => `${owners[id]};${id}`);
  fs.writeFileSync(ENV_OWNER_FILE, lines.join('\n') + (lines.length ? '\n' : ''), 'utf8');
  console.log(`📄 Updated ${ENV_OWNER_FILE}: ${ownerName};${envId}`);
}

/**
 * POST /api/env-click
 * Payload: { envId, envName, timestamp }
 * Simple analytics endpoint that logs a click event.
 */
app.post('/api/env-click', (req, res) => {
  const { envId, envName, timestamp } = req.body || {};
  // Minimal validation to avoid noisy logs
  if (!envId || !envName) {
    return res.status(400).json({ success: false, error: 'envId and envName are required' });
  }
  console.log(`🌐 ENV CLICKED: ${envName} (${envId}) at ${timestamp || new Date().toISOString()}`);
  res.json({ success: true });
});

/**
 * POST /api/save-name
 * Payload: { envId, envName, selectedName, timestamp }
 * Saves the selected owner name for a given environment id.
 */
app.post('/api/save-name', (req, res) => {
  const { envId, envName, selectedName, timestamp } = req.body || {};
  if (!envId || !selectedName) {
    return res.status(400).json({ success: false, error: 'envId and selectedName are required' });
  }

  try {
    saveOwner(envId, selectedName);
    console.log(`💾 NAME SAVED: '${selectedName}' for ${envName || envId} (${envId}) at ${timestamp || new Date().toISOString()}`);
    res.json({ success: true });
  } catch (err) {
    console.error('❌ Error saving owner:', err);
    res.status(500).json({ success: false, error: err.message });
  }
});

/**
 * GET /api/owners
 * Returns JSON object mapping envId -> ownerName.
 */
app.get('/api/owners', (req, res) => {
  try {
    const owners = readOwners();
    res.json(owners);
  } catch (err) {
    res.status(500).json({});
  }
});

app.get('/', (req, res) => {
  res.sendFile(path.join(__dirname, 'public', 'index.html'));
});

app.listen(PORT, () => {
  console.log(`🚀 Server running at http://localhost:${PORT}`);
  console.log(`💾 Owners file: ${ENV_OWNER_FILE}`);
});
