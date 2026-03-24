import nconf from 'nconf';
import * as path from 'node:path';

const configPath = path.join(__dirname, 'app-config.json');

nconf
  .env({
    separator: '__',
    lowerCase: true,
    parseValues: true,
  })
  .file({ file: configPath });

export default nconf;
