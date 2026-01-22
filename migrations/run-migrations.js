const mysql = require('mysql2/promise');
const fs = require('fs');
const path = require('path');
require('dotenv').config();

async function runMigrations() {
  let connection;

  try {
    // Create connection without database first
    connection = await mysql.createConnection({
      host: process.env.DB_HOST || 'localhost',
      port: process.env.DB_PORT || 3306,
      user: process.env.DB_USER || 'root',
      password: process.env.DB_PASSWORD || ''
    });

    console.log('✅ Connected to MySQL server');

    // Read SQL file
    const sqlFile = path.join(__dirname, 'create_tables.sql');
    let sql = fs.readFileSync(sqlFile, 'utf8');

    // Remove all comment lines (single-line comments starting with --)
    // This needs to happen before splitting by semicolon
    const lines = sql.split('\n');
    const cleanedLines = lines.map(line => {
      // Remove inline comments (-- comment at end of line)
      const commentIndex = line.indexOf('--');
      if (commentIndex !== -1) {
        // Check if it's not part of a string by checking quotes
        const beforeComment = line.substring(0, commentIndex);
        const singleQuotes = (beforeComment.match(/'/g) || []).length;
        const doubleQuotes = (beforeComment.match(/"/g) || []).length;
        
        // If even number of quotes, the -- is a comment, not part of string
        if (singleQuotes % 2 === 0 && doubleQuotes % 2 === 0) {
          return line.substring(0, commentIndex);
        }
      }
      return line;
    }).filter(line => {
      // Remove lines that are pure comments (start with -- after trimming)
      const trimmed = line.trim();
      return trimmed.length > 0 && !trimmed.startsWith('--');
    });

    sql = cleanedLines.join('\n');

    // Split SQL by semicolon and filter empty statements
    const statements = sql
      .split(';')
      .map(stmt => stmt.trim().replace(/\n/g, ' ').replace(/\s+/g, ' '))
      .filter(stmt => {
        // Filter out empty statements
        return stmt.length > 0;
      });

    // Execute each statement
    for (const statement of statements) {
      if (statement.trim()) {
        try {
          await connection.query(statement + ';');
          const preview = statement.length > 60 
            ? statement.substring(0, 60) + '...' 
            : statement;
          console.log('✅ Executed:', preview);
        } catch (error) {
          // Ignore "already exists" and "duplicate" errors, but log others
          if (!error.message.includes('already exists') && 
              !error.message.includes('Duplicate') &&
              !error.message.includes("doesn't exist")) {
            console.error('❌ Error executing statement:', error.message);
            console.error('   Statement:', statement.substring(0, 100));
            // Don't throw - continue with next statement
          } else if (error.message.includes("doesn't exist")) {
            // This is expected when dropping tables that don't exist
            const preview = statement.length > 60 
              ? statement.substring(0, 60) + '...' 
              : statement;
            console.log('⚠️  Skipped (expected):', preview);
          }
        }
      }
    }

    console.log('\n✅ Migrations completed successfully!');
  } catch (error) {
    console.error('❌ Migration error:', error);
    process.exit(1);
  } finally {
    if (connection) {
      await connection.end();
    }
  }
}

// Run migrations
runMigrations();

