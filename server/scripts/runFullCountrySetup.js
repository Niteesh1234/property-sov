import 'dotenv/config';
import { spawn } from 'node:child_process';

const batches = [
  ['USA', 'Canada', 'United Kingdom', 'Germany', 'India', 'Singapore'],
  ['Spain', 'Italy', 'Japan', 'UAE', 'Australia', 'Netherlands', 'France', 'Brazil'],
  ['South Africa', 'Mexico', 'Switzerland', 'Pakistan', 'Hong Kong', 'Norway', 'Ireland', 'Malaysia'],
  ['China', 'Belgium', 'Philippines', 'South Korea'],
];

function run(command, args, extraEnv = {}) {
  return new Promise((resolve, reject) => {
    const child = spawn(command, args, {
      stdio: 'inherit',
      env: { ...process.env, ...extraEnv },
    });

    child.on('exit', (code) => {
      if (code === 0) resolve();
      else reject(new Error(`${command} ${args.join(' ')} failed with exit code ${code}`));
    });
  });
}

try {
  await run('npm', ['run', 'seed:country-properties']);

  for (const batch of batches) {
    await run('npm', ['run', 'seed:country-portfolio'], {
      SEED_COUNTRIES: batch.join(','),
    });
  }

  await run('npm', ['run', 'seed:cope-cat']);
  await run('npm', ['run', 'seed:missing-analytics']);

  for (const batch of batches) {
    await run('npm', ['run', 'validate:countries'], {
      VALIDATE_COUNTRIES: batch.join(','),
    });
  }

  console.log('Full country setup complete.');
} catch (error) {
  console.error(error);
  process.exitCode = 1;
}