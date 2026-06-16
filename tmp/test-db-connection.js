const { Client } = require('pg');

(async () => {
  const tries = [
    { user: 'postgres', password: 'admin123' },
    { user: 'postgres', password: 'postgres' },
    { user: 'postgres', password: '' },
  ];
  for (const t of tries) {
    const client = new Client({ host: 'localhost', port: 5432, user: t.user, password: t.password, database: 'postgres' });
    try {
      await client.connect();
      console.log('OK', JSON.stringify(t));
      await client.end();
      return;
    } catch (err) {
      console.log('FAIL', JSON.stringify(t), err.message);
    }
  }
})();
