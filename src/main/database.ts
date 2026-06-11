import Database from 'better-sqlite3'
import { app } from 'electron'
import path from 'path'

let db: Database.Database | null = null

export function getDatabase(): Database.Database {
    if (db) return db

    const userDataPath = app.getPath('userData')
    const dbPath = path.join(userDataPath, 'padilla-estimator.db')

    db = new Database(dbPath)

    // Enable WAL mode for better performance
    db.pragma('journal_mode = WAL')
    db.pragma('foreign_keys = ON')

    runMigrations(db)

    return db
}

export function closeDatabase(): void {
    if (db) {
        db.close()
        db = null
    }
}

function runMigrations(database: Database.Database): void {
    // Create migrations table
    database.exec(`
    CREATE TABLE IF NOT EXISTS migrations (
      id   INTEGER PRIMARY KEY AUTOINCREMENT,
      name TEXT    NOT NULL UNIQUE,
      run_at DATETIME DEFAULT CURRENT_TIMESTAMP
    )
  `)

    const applied = database
        .prepare('SELECT name FROM migrations')
        .all()
        .map((r: any) => r.name as string)

    const migrations: Record<string, () => void> = {
        '001_initial': () => migration001(database),
        '002_clients': () => migration002(database),
        '003_workers': () => migration003(database),
        '004_estimate_expired_status': () => migration004(database)
    }

    for (const [name, fn] of Object.entries(migrations)) {
        if (!applied.includes(name)) {
            fn()
            database.prepare('INSERT INTO migrations (name) VALUES (?)').run(name)
        }
    }
}

function migration001(database: Database.Database): void {
    database.exec(`
    CREATE TABLE IF NOT EXISTS estimates (
      id              INTEGER  PRIMARY KEY AUTOINCREMENT,
      estimate_number TEXT     NOT NULL UNIQUE,
      client_name     TEXT     NOT NULL DEFAULT '',
      client_address  TEXT     NOT NULL DEFAULT '',
      project_type    TEXT     NOT NULL DEFAULT 'regular',
      status          TEXT     NOT NULL DEFAULT 'draft'
                               CHECK(status IN ('draft','pending','sent','approved','rejected','expired','pending_response')),  
      currency        TEXT     NOT NULL DEFAULT 'USD'
                               CHECK(currency IN ('USD','MXN')),
      unit_system     TEXT     NOT NULL DEFAULT 'imperial'
                               CHECK(unit_system IN ('imperial','metric')),
      total_amount    REAL     NOT NULL DEFAULT 0,
      data_json       TEXT     NOT NULL DEFAULT '{}',
      notes           TEXT     NOT NULL DEFAULT '',
      created_at      DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
      updated_at      DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP
    );

    CREATE INDEX IF NOT EXISTS idx_estimates_number     ON estimates(estimate_number);
    CREATE INDEX IF NOT EXISTS idx_estimates_client     ON estimates(client_name);
    CREATE INDEX IF NOT EXISTS idx_estimates_status     ON estimates(status);
    CREATE INDEX IF NOT EXISTS idx_estimates_created_at ON estimates(created_at);

    CREATE TRIGGER IF NOT EXISTS estimates_updated_at
      AFTER UPDATE ON estimates
    BEGIN
      UPDATE estimates SET updated_at = CURRENT_TIMESTAMP WHERE id = NEW.id;
    END;

    CREATE TABLE IF NOT EXISTS settings (
      key   TEXT PRIMARY KEY,
      value TEXT NOT NULL DEFAULT ''
    );

    CREATE TABLE IF NOT EXISTS templates (
      id         INTEGER  PRIMARY KEY AUTOINCREMENT,
      name       TEXT     NOT NULL,
      type       TEXT     NOT NULL DEFAULT 'custom',
      data_json  TEXT     NOT NULL DEFAULT '{}',
      created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP
    );
  `)

    // Seed default settings
    const insertSetting = database.prepare(
        'INSERT OR IGNORE INTO settings (key, value) VALUES (?, ?)'
    )
    insertSetting.run('language', 'en')
    insertSetting.run('unitSystem', 'imperial')
    insertSetting.run('currency', 'USD')
    insertSetting.run('exchangeRate', '17.5')
    insertSetting.run('theme', 'dark')
    insertSetting.run('companyName', "Padilla's Concrete L.L.C.")
    insertSetting.run('companyPhone', '')
    insertSetting.run('companyAddress', '')
    insertSetting.run('companyLogo', '')

    // Seed default templates
    seedTemplates(database)
}

function seedTemplates(database: Database.Database): void {
    const insert = database.prepare(
        'INSERT OR IGNORE INTO templates (name, type, data_json) VALUES (?, ?, ?)'
    )

    insert.run(
        'Regular Slab',
        'regular',
        JSON.stringify({
            projectType: 'regular',
            sections: { demolition: { enabled: false }, materials: { items: [] } }
        })
    )

    insert.run(
        'Stamped Concrete',
        'stamped',
        JSON.stringify({
            projectType: 'stamped',
            sections: {
                demolition: { enabled: false },
                materials: {
                    items: [
                        { id: '1', name: 'Color', qty: 1, unitPrice: 0 },
                        { id: '2', name: 'Stamps', qty: 1, unitPrice: 0 },
                        { id: '3', name: 'Sealer', qty: 1, unitPrice: 0 }
                    ]
                }
            }
        })
    )

    insert.run(
        'Demolition Only',
        'demolition',
        JSON.stringify({
            projectType: 'demolition',
            sections: { demolition: { enabled: true } }
        })
    )

    insert.run(
        'Driveway',
        'driveway',
        JSON.stringify({
            projectType: 'driveway',
            sections: { demolition: { enabled: true }, materials: { items: [] } }
        })
    )

    insert.run(
        'Patio + Sidewalk',
        'patio_sidewalk',
        JSON.stringify({
            projectType: 'patio',
            sections: { materials: { items: [] } }
        })
    )
}

function migration002(database: Database.Database): void {
    database.exec(`
    CREATE TABLE IF NOT EXISTS clients (
      id         INTEGER  PRIMARY KEY AUTOINCREMENT,
      name       TEXT     NOT NULL,
      phone      TEXT     NOT NULL DEFAULT '',
      address    TEXT     NOT NULL DEFAULT '',
      city       TEXT     NOT NULL DEFAULT '',
      state      TEXT     NOT NULL DEFAULT '',
      zip        TEXT     NOT NULL DEFAULT '',
      country    TEXT     NOT NULL DEFAULT 'US',
      created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP
    );
    CREATE INDEX IF NOT EXISTS idx_clients_name ON clients(name);
  `)
}

function migration003(database: Database.Database): void {
    database.exec(`
    CREATE TABLE IF NOT EXISTS workers (
      id               INTEGER  PRIMARY KEY AUTOINCREMENT,
      name             TEXT     NOT NULL,
      phone            TEXT     NOT NULL DEFAULT '',
      role             TEXT     NOT NULL DEFAULT '',
      default_pay_rate REAL     NOT NULL DEFAULT 0,
      default_pay_mode TEXT     NOT NULL DEFAULT 'day'
                                CHECK(default_pay_mode IN ('day','hour')),
      notes            TEXT     NOT NULL DEFAULT '',
      created_at       DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP
    );
    CREATE INDEX IF NOT EXISTS idx_workers_name ON workers(name);

    CREATE TABLE IF NOT EXISTS work_entries (
      id            INTEGER  PRIMARY KEY AUTOINCREMENT,
      worker_id     INTEGER  NOT NULL REFERENCES workers(id) ON DELETE CASCADE,
      entry_date    TEXT     NOT NULL,
      description   TEXT     NOT NULL DEFAULT '',
      pay_rate      REAL     NOT NULL DEFAULT 0,
      pay_mode      TEXT     NOT NULL DEFAULT 'day'
                             CHECK(pay_mode IN ('day','hour')),
      quantity      REAL     NOT NULL DEFAULT 1,
      estimate_ref  TEXT     NOT NULL DEFAULT '',
      created_at    DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP
    );
    CREATE INDEX IF NOT EXISTS idx_work_entries_worker ON work_entries(worker_id);
    CREATE INDEX IF NOT EXISTS idx_work_entries_date   ON work_entries(entry_date);
  `)
}

function migration004(database: Database.Database): void {
    // H-16: the original migration was a sequence of DDL+DML statements
    // executed one-by-one. If the process died mid-way (power loss, crash)
    // the DB could end up with the trigger dropped but the table not yet
    // renamed, leaving the schema inconsistent. Wrap the whole sequence in
    // a single transaction so SQLite rolls back on any error.
    const tx = database.transaction(() => {
        database.exec(`
    DROP TRIGGER IF EXISTS estimates_updated_at;

    CREATE TABLE estimates_new (
      id              INTEGER  PRIMARY KEY AUTOINCREMENT,
      estimate_number TEXT     NOT NULL UNIQUE,
      client_name     TEXT     NOT NULL DEFAULT '',
      client_address  TEXT     NOT NULL DEFAULT '',
      project_type    TEXT     NOT NULL DEFAULT 'regular',
      status          TEXT     NOT NULL DEFAULT 'draft'
                               CHECK(status IN ('draft','pending','sent','approved','rejected','expired','pending_response')),
      currency        TEXT     NOT NULL DEFAULT 'USD'
                               CHECK(currency IN ('USD','MXN')),
      unit_system     TEXT     NOT NULL DEFAULT 'imperial'
                               CHECK(unit_system IN ('imperial','metric')),
      total_amount    REAL     NOT NULL DEFAULT 0,
      data_json       TEXT     NOT NULL DEFAULT '{}',
      notes           TEXT     NOT NULL DEFAULT '',
      created_at      DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
      updated_at      DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP
    );

    INSERT INTO estimates_new (
      id, estimate_number, client_name, client_address, project_type, status,
      currency, unit_system, total_amount, data_json, notes, created_at, updated_at
    )
    SELECT
      id, estimate_number, client_name, client_address, project_type, status,
      currency, unit_system, total_amount, data_json, notes, created_at, updated_at
    FROM estimates;

    DROP TABLE estimates;
    ALTER TABLE estimates_new RENAME TO estimates;

    CREATE INDEX IF NOT EXISTS idx_estimates_number     ON estimates(estimate_number);
    CREATE INDEX IF NOT EXISTS idx_estimates_client     ON estimates(client_name);
    CREATE INDEX IF NOT EXISTS idx_estimates_status     ON estimates(status);
    CREATE INDEX IF NOT EXISTS idx_estimates_created_at ON estimates(created_at);

    CREATE TRIGGER IF NOT EXISTS estimates_updated_at
      AFTER UPDATE ON estimates
    BEGIN
      UPDATE estimates SET updated_at = CURRENT_TIMESTAMP WHERE id = NEW.id;
    END;
  `)
    })
    tx()
}

export function getNextEstimateNumber(database: Database.Database): string {
    const year = new Date().getFullYear()
    // H-41: order by the numeric suffix rather than by row id. If a row
    // with a higher suffix is ever inserted with a smaller id (e.g. data
    // import), the next number still collides safely.
    const row = database
        .prepare(
            `SELECT estimate_number FROM estimates
       WHERE estimate_number LIKE ?
       ORDER BY CAST(SUBSTR(estimate_number, 10) AS INTEGER) DESC LIMIT 1`
        )
        .get(`EST-${year}-%`) as { estimate_number: string } | undefined

    if (!row) return `EST-${year}-001`

    const parts = row.estimate_number.split('-')
    const lastNum = parseInt(parts[2] || '0', 10)
    return `EST-${year}-${String(lastNum + 1).padStart(3, '0')}`
}
