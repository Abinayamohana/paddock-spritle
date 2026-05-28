const mongoose = require('mongoose');
const Project = require('./server/src/models/Project');

async function run() {
  await mongoose.connect('mongodb://localhost:27017/paddock' || process.env.MONGODB_URI);
  const projects = await Project.find({});
  console.log('Projects in DB:', JSON.stringify(projects, null, 2));
  process.exit(0);
}

run().catch(err => {
  console.error(err);
  process.exit(1);
});
