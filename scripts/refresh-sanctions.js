// Fetch all sanctions sources once and save data/sanctions-snapshot.json.   npm run refresh:sanctions
const { refreshSanctions, sanctionsFor, sanctionsStatus } = require('../lib/sanctions');

refreshSanctions().then(() => {
  console.log(sanctionsStatus());
  if (process.argv[2]) console.log(JSON.stringify(sanctionsFor(process.argv[2]), null, 1));
});
