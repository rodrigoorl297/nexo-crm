const { Client } = require('ssh2');

const conn = new Client();

const commands = [
  'apt-get update',
  'apt-get install -y docker.io',
  'systemctl start docker',
  'systemctl enable docker',
  'docker rm -f evolution-api || true',
  'docker run -d --name evolution-api -p 8080:8080 -e AUTHENTICATION_TYPE=apikey -e AUTHENTICATION_API_KEY=NexoCrmEvolutionKey2026 -e DATABASE_PROVIDER=postgresql -e DATABASE_CONNECTION_URI=postgres://postgres.bhpjxoyhgzpvwatazksp:NexoCrmPass2026!@aws-1-sa-east-1.pooler.supabase.com:6543/postgres atendai/evolution-api:latest'
];

conn.on('ready', () => {
  console.log('SSH :: Conectado com sucesso na Hostinger.');
  
  // Junta os comandos todos em um so separados por && e roda
  const script = commands.join(' && ');
  console.log('SSH :: Executando comandos de instalacao no servidor...');
  
  conn.exec(script, (err, stream) => {
    if (err) throw err;
    stream.on('close', (code, signal) => {
      console.log('SSH :: Instalação da Evolution API concluída. Código de saída:', code);
      conn.end();
    }).on('data', (data) => {
      console.log('STDOUT: ' + data);
    }).stderr.on('data', (data) => {
      console.error('STDERR: ' + data);
    });
  });
}).connect({
  host: '2.24.217.196',
  port: 22,
  username: 'root',
  password: 'Rodrigoorlando297#',
  readyTimeout: 30000
});
